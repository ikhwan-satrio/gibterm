use serde::Serialize;

use crate::modules::workspace::{resolve_path, WorkspaceEnv};

#[derive(Serialize)]
pub struct EditorLaunch {
    pub program: String,
    pub args: Vec<String>,
    pub cwd: String,
    pub title: String,
}

fn fallback_editor() -> &'static str {
    #[cfg(windows)]
    {
        "notepad.exe"
    }
    #[cfg(not(windows))]
    {
        "vi"
    }
}

fn split_editor_command(raw: &str) -> Option<(String, Vec<String>)> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }
    let parts = shell_words::split(trimmed).unwrap_or_else(|_| vec![trimmed.to_string()]);
    let mut iter = parts.into_iter();
    let program = iter.next()?;
    if program.trim().is_empty() {
        return None;
    }
    Some((program, iter.collect()))
}

fn resolve_editor() -> (String, Vec<String>) {
    let configured = ["EDITOR", "VISUAL"]
        .iter()
        .find_map(|key| std::env::var(key).ok())
        .and_then(|raw| split_editor_command(&raw));
    configured.unwrap_or_else(|| (fallback_editor().to_string(), Vec::new()))
}

#[tauri::command]
pub fn fs_editor_command(
    path: String,
    workspace: Option<WorkspaceEnv>,
) -> Result<EditorLaunch, String> {
    let workspace = WorkspaceEnv::from_option(workspace);
    let resolved = resolve_path(&path, &workspace);
    let canonical =
        std::fs::canonicalize(&resolved).map_err(|e| format!("file not accessible: {e}"))?;
    let meta = std::fs::metadata(&canonical).map_err(|e| e.to_string())?;
    if !meta.is_file() {
        return Err(format!("not a file: {}", canonical.display()));
    }
    let parent = canonical
        .parent()
        .ok_or_else(|| "file has no parent directory".to_string())?;
    let title = canonical
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or("File")
        .to_string();
    let (program, mut args) = resolve_editor();
    args.push(canonical.to_string_lossy().into_owned());
    Ok(EditorLaunch {
        program,
        args,
        cwd: super::to_canon(parent),
        title,
    })
}

#[tauri::command]
pub fn fs_canonicalize(path: String, workspace: Option<WorkspaceEnv>) -> Result<String, String> {
    let workspace = WorkspaceEnv::from_option(workspace);
    let p = resolve_path(&path, &workspace);
    let canon = std::fs::canonicalize(&p).map_err(|e| e.to_string())?;
    Ok(super::to_canon(&canon))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splits_editor_with_arguments_and_quotes() {
        assert_eq!(
            split_editor_command("code --wait"),
            Some(("code".into(), vec!["--wait".into()]))
        );
        assert_eq!(
            split_editor_command("\"/opt/my editor/bin/edit\" -f"),
            Some(("/opt/my editor/bin/edit".into(), vec!["-f".into()]))
        );
        assert_eq!(split_editor_command("   "), None);
    }
}
