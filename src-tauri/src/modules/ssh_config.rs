use serde::Serialize;
use std::fs;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SshConfigHost {
    pub alias: String,
    pub host_name: String,
    pub user: Option<String>,
    pub port: Option<u16>,
    pub identity_file: Option<String>,
}

fn parse_ssh_config(content: &str) -> Vec<SshConfigHost> {
    let mut hosts = Vec::new();
    let mut current: Vec<SshConfigHost> = Vec::new();
    let mut in_match = false;

    let flush = |current: &mut Vec<SshConfigHost>, hosts: &mut Vec<SshConfigHost>| {
        hosts.append(current);
    };

    for raw_line in content.lines() {
        let trimmed = raw_line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        let mut line = trimmed;
        for (index, ch) in trimmed.char_indices() {
            if ch == '#'
                && index > 0
                && trimmed[..index].chars().last().is_some_and(char::is_whitespace)
            {
                line = trimmed[..index].trim_end();
                break;
            }
        }

        let (keyword, value) = match line.split_once(char::is_whitespace) {
            Some((key, rest)) => {
                let rest = rest.trim();
                (
                    key.trim().to_ascii_lowercase(),
                    rest.strip_prefix('=').unwrap_or(rest).trim(),
                )
            }
            None => match line.split_once('=') {
                Some((key, rest)) => (key.trim().to_ascii_lowercase(), rest.trim()),
                None => (line.to_ascii_lowercase(), ""),
            },
        };

        match keyword.as_str() {
            "host" => {
                flush(&mut current, &mut hosts);
                in_match = false;
                for alias in value.split_whitespace() {
                    if alias.contains('*') || alias.contains('?') || alias.contains('!') {
                        continue;
                    }
                    current.push(SshConfigHost {
                        alias: alias.to_string(),
                        host_name: alias.to_string(),
                        user: None,
                        port: None,
                        identity_file: None,
                    });
                }
            }
            "match" => {
                flush(&mut current, &mut hosts);
                in_match = true;
            }
            _ if in_match || current.is_empty() => {}
            "hostname" if !value.is_empty() => {
                for host in &mut current {
                    host.host_name = value.to_string();
                }
            }
            "user" if !value.is_empty() => {
                for host in &mut current {
                    host.user = Some(value.to_string());
                }
            }
            "port" => {
                if let Ok(port) = value.parse::<u16>() {
                    for host in &mut current {
                        host.port = Some(port);
                    }
                }
            }
            "identityfile" if !value.is_empty() => {
                for host in &mut current {
                    if host.identity_file.is_none() {
                        host.identity_file = Some(value.to_string());
                    }
                }
            }
            _ => {}
        }
    }

    flush(&mut current, &mut hosts);
    hosts
}

fn expand_identity_file(value: String, home: Option<&std::path::Path>) -> String {
    let Some(home) = home else {
        return value;
    };
    match value.strip_prefix("~/") {
        Some(rest) => home.join(rest).to_string_lossy().into_owned(),
        None => value,
    }
}

#[tauri::command]
pub fn ssh_config_list() -> Result<Vec<SshConfigHost>, String> {
    let home = dirs::home_dir();
    let Some(home_dir) = home.as_ref() else {
        return Ok(Vec::new());
    };
    let path = home_dir.join(".ssh").join("config");
    let content = match fs::read_to_string(&path) {
        Ok(content) => content,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(error) => return Err(format!("Failed to read ~/.ssh/config: {error}")),
    };

    let mut hosts = parse_ssh_config(&content);
    for host in &mut hosts {
        if let Some(identity) = host.identity_file.take() {
            host.identity_file = Some(expand_identity_file(identity, home.as_deref()));
        }
    }
    Ok(hosts)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_basic_host_directives() {
        let config = r#"
            # dev server
            Host dev
                HostName 10.0.0.4
                User alice
                Port 2222
                IdentityFile ~/.ssh/dev_key

            Host prod1 prod2
                HostName prod.example.com
                User deploy
                Port nope
        "#;

        let hosts = parse_ssh_config(config);
        assert_eq!(hosts.len(), 3);
        assert_eq!(
            hosts[0],
            SshConfigHost {
                alias: "dev".into(),
                host_name: "10.0.0.4".into(),
                user: Some("alice".into()),
                port: Some(2222),
                identity_file: Some("~/.ssh/dev_key".into()),
            }
        );
        assert_eq!(hosts[1].alias, "prod1");
        assert_eq!(hosts[2].alias, "prod2");
        for host in &hosts[1..] {
            assert_eq!(host.host_name, "prod.example.com");
            assert_eq!(host.user.as_deref(), Some("deploy"));
            assert_eq!(host.port, None);
        }
    }

    #[test]
    fn skips_wildcards_and_match_blocks() {
        let config = r#"
            Host *
                User root
            Host web?
                HostName wild.example.com
            Match host foo
                User bad
            Host good
                HostName good.example.com
        "#;

        let hosts = parse_ssh_config(config);
        assert_eq!(hosts.len(), 1);
        assert_eq!(hosts[0].alias, "good");
        assert_eq!(hosts[0].host_name, "good.example.com");
        assert_eq!(hosts[0].user, None);
    }

    #[test]
    fn handles_case_comments_and_defaults() {
        let config = r#"
            host Box # inline comment
                HOSTNAME box.local # trailing comment
                USER bob
            Host Plain
        "#;

        let hosts = parse_ssh_config(config);
        assert_eq!(hosts.len(), 2);
        assert_eq!(hosts[0].alias, "Box");
        assert_eq!(hosts[0].host_name, "box.local");
        assert_eq!(hosts[0].user.as_deref(), Some("bob"));
        assert_eq!(hosts[1].alias, "Plain");
        assert_eq!(hosts[1].host_name, "Plain");
    }

    #[test]
    fn parses_equals_syntax_and_hash_in_values() {
        let config = r#"
            Host compact
                HostName=10.0.0.9
                User=ops
                Port=2200
                IdentityFile=/keys/deploy#1
        "#;

        let hosts = parse_ssh_config(config);
        assert_eq!(hosts.len(), 1);
        assert_eq!(hosts[0].host_name, "10.0.0.9");
        assert_eq!(hosts[0].user.as_deref(), Some("ops"));
        assert_eq!(hosts[0].port, Some(2200));
        assert_eq!(hosts[0].identity_file.as_deref(), Some("/keys/deploy#1"));
    }
}
