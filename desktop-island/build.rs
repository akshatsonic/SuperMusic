use std::env;
use std::fs;
use std::path::PathBuf;

fn main() {
    if env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("windows") {
        return;
    }

    println!("cargo:rerun-if-changed=vendor/WebView2Loader.dll");

    let manifest_dir = PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap());
    let dll_src = manifest_dir.join("vendor").join("WebView2Loader.dll");
    if !dll_src.exists() {
        return;
    }

    // OUT_DIR is target/<profile>/build/<crate>-<hash>/out -> go up 3 levels to target/<profile>
    if let Ok(out_dir) = env::var("OUT_DIR") {
        let out_path = PathBuf::from(out_dir);
        if let Some(target_profile_dir) = out_path.ancestors().nth(3) {
            let dst = target_profile_dir.join("WebView2Loader.dll");
            let _ = fs::copy(&dll_src, &dst);
        }
    }
}
