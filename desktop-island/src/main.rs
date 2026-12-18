#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod audio;
mod autostart;
mod smtc;
mod tray;

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use base64::Engine as _;
use tao::dpi::{LogicalPosition, LogicalSize};
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder};
use tao::platform::windows::{WindowBuilderExtWindows, WindowExtWindows};
use tao::window::WindowBuilder;
use windows::core::PCWSTR;
use windows::Win32::Foundation::{GetLastError, ERROR_ALREADY_EXISTS, HWND, POINT, RECT};
use windows::Win32::System::Threading::CreateMutexW;
use windows::Win32::UI::WindowsAndMessaging::{
    GetCursorPos, GetWindowLongW, GetWindowRect, SetWindowLongW, SetWindowPos, ShowWindow,
    SystemParametersInfoW, GWL_EXSTYLE, HWND_TOPMOST, SPI_GETWORKAREA, SWP_NOACTIVATE, SWP_NOMOVE,
    SWP_NOSIZE, SW_HIDE, SW_SHOWNOACTIVATE, SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS, WS_EX_NOACTIVATE,
    WS_EX_TOOLWINDOW, WS_EX_TOPMOST,
};
use wry::{WebContext, WebViewBuilder};

use crate::smtc::{MediaCommand, MediaSnapshot};
use crate::tray::TrayAction;

// Tight DWM-transparent logical sizes (no SetWindowRgn so DWM per-pixel alpha stays 100% pure)
const COMPACT_W: f64 = 272.0;
const COMPACT_H: f64 = 56.0;
const COMPACT_HUD_H: f64 = 92.0;
const EXPANDED_W: f64 = 408.0;
const EXPANDED_H: f64 = 178.0;

const FONT_BYTES: &[u8] = include_bytes!("../../public/fonts/plus-jakarta-sans.woff2");
const UI_HTML_TEMPLATE: &str = include_str!("ui.html");

#[derive(Debug)]
enum UserEvent {
    MediaUpdate(MediaSnapshot),
    Ipc(String),
    Tray(TrayAction),
}

fn build_embedded_html() -> String {
    let font_b64 = base64::engine::general_purpose::STANDARD.encode(FONT_BYTES);
    let font_face = format!(
        "@font-face {{ font-family: 'Plus Jakarta Sans'; src: url('data:font/woff2;base64,{}') format('woff2'); font-weight: 200 800; font-style: normal; font-display: swap; }}",
        font_b64
    );
    UI_HTML_TEMPLATE.replace("/*__SM_FONT_FACE__*/", &font_face)
}

fn webview_data_dir() -> PathBuf {
    let base = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir);
    let dir = base.join("SuperMusicIsland").join("WebView2");
    let _ = std::fs::create_dir_all(&dir);
    dir
}

fn ensure_single_instance() -> bool {
    unsafe {
        let name: Vec<u16> = "Local\\SuperMusicHyperOSIslandMutex"
            .encode_utf16()
            .chain(std::iter::once(0))
            .collect();
        let _ = CreateMutexW(None, true, PCWSTR(name.as_ptr()));
        GetLastError() != ERROR_ALREADY_EXISTS
    }
}

/// Preserves tao's pure DwmEnableBlurBehindWindow transparency and only adds
/// non-activating topmost tool-window flags (never calls DwmExtendFrameIntoClientArea or SetWindowRgn).
fn configure_frameless_transparent_window(hwnd: HWND) {
    unsafe {
        let ex = GetWindowLongW(hwnd, GWL_EXSTYLE) as u32;
        let clean_ex = ex | WS_EX_TOOLWINDOW.0 | WS_EX_TOPMOST.0 | WS_EX_NOACTIVATE.0;
        SetWindowLongW(hwnd, GWL_EXSTYLE, clean_ex as i32);
    }
}

fn set_window_visible_noactivate(hwnd: HWND, webview: &wry::WebView, show: bool) {
    let _ = webview.set_visible(show);
    unsafe {
        if show {
            let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE,
            );
        } else {
            let _ = ShowWindow(hwnd, SW_HIDE);
        }
    }
}

fn get_work_area() -> Option<RECT> {
    unsafe {
        let mut work = RECT::default();
        if SystemParametersInfoW(
            SPI_GETWORKAREA,
            0,
            Some((&mut work as *mut RECT).cast()),
            SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0),
        )
        .is_ok()
        {
            Some(work)
        } else {
            None
        }
    }
}

fn snap_window_top_center(hwnd: HWND, logical_w: f64, logical_h: f64, scale_factor: f64) {
    unsafe {
        if let Some(work) = get_work_area() {
            let phys_w = (logical_w * scale_factor).round() as i32;
            let phys_h = (logical_h * scale_factor).round() as i32;
            let work_w = work.right - work.left;
            let x = work.left + (work_w - phys_w) / 2;
            let y = work.top;
            let _ = SetWindowPos(hwnd, HWND_TOPMOST, x, y, phys_w, phys_h, SWP_NOACTIVATE);
        }
    }
}

/// Smoothly resizes the frameless window around its horizontal center so expanding/collapsing
/// stays symmetrically aligned whether docked at top-center or dragged anywhere on screen.
fn resize_preserving_center(
    hwnd: HWND,
    logical_w: f64,
    logical_h: f64,
    scale_factor: f64,
    custom_position: bool,
) {
    if !custom_position {
        snap_window_top_center(hwnd, logical_w, logical_h, scale_factor);
        return;
    }

    unsafe {
        let mut rect = RECT::default();
        if GetWindowRect(hwnd, &mut rect).is_ok() {
            let center_x = (rect.left + rect.right) / 2;
            let phys_w = (logical_w * scale_factor).round() as i32;
            let phys_h = (logical_h * scale_factor).round() as i32;
            let x = center_x - phys_w / 2;
            let y = rect.top;
            let _ = SetWindowPos(hwnd, HWND_TOPMOST, x, y, phys_w, phys_h, SWP_NOACTIVATE);
        }
    }
}

#[derive(Clone, Copy)]
struct DragState {
    start_cursor_x: i32,
    start_cursor_y: i32,
    start_win_x: i32,
    start_win_y: i32,
}

fn begin_drag(hwnd: HWND) -> Option<DragState> {
    unsafe {
        let mut pt = POINT::default();
        let mut rect = RECT::default();
        if GetCursorPos(&mut pt).is_ok() && GetWindowRect(hwnd, &mut rect).is_ok() {
            Some(DragState {
                start_cursor_x: pt.x,
                start_cursor_y: pt.y,
                start_win_x: rect.left,
                start_win_y: rect.top,
            })
        } else {
            None
        }
    }
}

fn update_drag(hwnd: HWND, drag: DragState, current_logical_w: f64, scale_factor: f64) -> bool {
    unsafe {
        let mut pt = POINT::default();
        if GetCursorPos(&mut pt).is_err() {
            return false;
        }
        let mut x = drag.start_win_x + (pt.x - drag.start_cursor_x);
        let mut y = drag.start_win_y + (pt.y - drag.start_cursor_y);
        let mut snapped = false;

        if let Some(work) = get_work_area() {
            let phys_w = (current_logical_w * scale_factor).round() as i32;
            let center_x = work.left + ((work.right - work.left) - phys_w) / 2;
            let snap_dist = (20.0 * scale_factor).round() as i32;
            if (x - center_x).abs() <= snap_dist && (y - work.top).abs() <= snap_dist {
                x = center_x;
                y = work.top;
                snapped = true;
            }
        }

        let _ = SetWindowPos(
            hwnd,
            HWND_TOPMOST,
            x,
            y,
            0,
            0,
            SWP_NOSIZE | SWP_NOACTIVATE,
        );
        snapped
    }
}

fn push_snapshot(webview: &wry::WebView, snap: &MediaSnapshot) {
    if let Ok(json) = serde_json::to_string(snap) {
        let js = format!("window.__smUpdate && window.__smUpdate({});", json);
        let _ = webview.evaluate_script(&js);
    }
}

fn main() {
    autostart::register_url_protocol();

    if !ensure_single_instance() {
        return;
    }

    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let proxy_ipc = event_loop.create_proxy();
    let proxy_smtc = event_loop.create_proxy();
    let proxy_tray = event_loop.create_proxy();

    let window = WindowBuilder::new()
        .with_title("")
        .with_decorations(false)
        .with_undecorated_shadow(false)
        .with_transparent(true)
        .with_always_on_top(true)
        .with_skip_taskbar(true)
        .with_resizable(false)
        .with_focused(false)
        .with_visible(true)
        .with_inner_size(LogicalSize::new(COMPACT_W, COMPACT_H))
        .with_position(LogicalPosition::new(0.0, 0.0))
        .build(&event_loop)
        .expect("Failed to create SuperMusic Island window");

    let hwnd = HWND(window.hwnd() as *mut std::ffi::c_void);
    let scale_factor = window.scale_factor();
    configure_frameless_transparent_window(hwnd);
    snap_window_top_center(hwnd, COMPACT_W, COMPACT_H, scale_factor);

    let mut web_context = WebContext::new(Some(webview_data_dir()));
    let html = build_embedded_html();
    let webview = WebViewBuilder::with_web_context(&mut web_context)
        .with_transparent(true)
        .with_devtools(cfg!(debug_assertions))
        .with_html(html)
        .with_ipc_handler(move |req| {
            let _ = proxy_ipc.send_event(UserEvent::Ipc(req.body().to_string()));
        })
        .build(&window)
        .expect("Failed to initialize WebView2");

    set_window_visible_noactivate(hwnd, &webview, true);

    let cmd_tx = smtc::spawn_smtc_worker(move |snap| {
        let _ = proxy_smtc.send_event(UserEvent::MediaUpdate(snap));
    });

    let visible_flag = Arc::new(AtomicBool::new(true));
    let auto_hide_flag = Arc::new(AtomicBool::new(false));
    let mut manually_hidden = false;
    let mut custom_position = false;
    let mut is_expanded = false;
    let mut hud_open = false;
    let mut drag_state: Option<DragState> = None;
    let mut last_snapshot: Option<MediaSnapshot> = None;

    let current_size = |exp: bool, hud: bool| -> (f64, f64) {
        if exp {
            (EXPANDED_W, EXPANDED_H)
        } else if hud {
            (COMPACT_W, COMPACT_HUD_H)
        } else {
            (COMPACT_W, COMPACT_H)
        }
    };

    tray::spawn_tray(
        Arc::clone(&visible_flag),
        Arc::clone(&auto_hide_flag),
        move |action| {
            let _ = proxy_tray.send_event(UserEvent::Tray(action));
        },
    );

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;

        match event {
            Event::UserEvent(UserEvent::MediaUpdate(snap)) => {
                let should_show =
                    !manually_hidden && (!auto_hide_flag.load(Ordering::Relaxed) || snap.active);
                let currently_visible = visible_flag.load(Ordering::Relaxed);
                if should_show != currently_visible {
                    set_window_visible_noactivate(hwnd, &webview, should_show);
                    visible_flag.store(should_show, Ordering::Relaxed);
                    if should_show && !custom_position {
                        let (w, h) = current_size(is_expanded, hud_open);
                        snap_window_top_center(hwnd, w, h, window.scale_factor());
                    }
                }

                push_snapshot(&webview, &snap);
                last_snapshot = Some(snap);
            }

            Event::UserEvent(UserEvent::Ipc(msg)) => {
                if msg == "ready" {
                    if let Some(ref snap) = last_snapshot {
                        push_snapshot(&webview, snap);
                    }
                } else if msg == "expand" {
                    is_expanded = true;
                    let (w, h) = current_size(is_expanded, hud_open);
                    resize_preserving_center(hwnd, w, h, window.scale_factor(), custom_position);
                } else if msg == "collapse" {
                    is_expanded = false;
                    let (w, h) = current_size(is_expanded, hud_open);
                    resize_preserving_center(hwnd, w, h, window.scale_factor(), custom_position);
                } else if msg == "hud_show" {
                    hud_open = true;
                    let (w, h) = current_size(is_expanded, hud_open);
                    resize_preserving_center(hwnd, w, h, window.scale_factor(), custom_position);
                } else if msg == "hud_hide" {
                    hud_open = false;
                    let (w, h) = current_size(is_expanded, hud_open);
                    resize_preserving_center(hwnd, w, h, window.scale_factor(), custom_position);
                } else if msg == "drag_start" {
                    drag_state = begin_drag(hwnd);
                } else if msg == "drag_move" {
                    if let Some(drag) = drag_state {
                        let (w, _) = current_size(is_expanded, hud_open);
                        let snapped = update_drag(hwnd, drag, w, window.scale_factor());
                        custom_position = !snapped;
                    }
                } else if msg == "drag_end" {
                    drag_state = None;
                } else if msg == "recenter" {
                    custom_position = false;
                    let (w, h) = current_size(is_expanded, hud_open);
                    snap_window_top_center(hwnd, w, h, window.scale_factor());
                } else if msg == "playpause" {
                    let _ = cmd_tx.send(MediaCommand::PlayPause);
                } else if msg == "next" {
                    let _ = cmd_tx.send(MediaCommand::Next);
                } else if msg == "prev" {
                    let _ = cmd_tx.send(MediaCommand::Previous);
                } else if msg == "mute" {
                    let _ = cmd_tx.send(MediaCommand::ToggleMute);
                } else if msg == "hide" {
                    manually_hidden = true;
                    is_expanded = false;
                    hud_open = false;
                    set_window_visible_noactivate(hwnd, &webview, false);
                    visible_flag.store(false, Ordering::Relaxed);
                } else if let Some(rest) = msg.strip_prefix("volume:") {
                    if let Ok(v) = rest.parse::<u8>() {
                        let _ = cmd_tx.send(MediaCommand::SetVolume(v));
                    }
                } else if let Some(rest) = msg.strip_prefix("seek:") {
                    if let Ok(sec) = rest.parse::<f64>() {
                        let _ = cmd_tx.send(MediaCommand::Seek(sec));
                    }
                }
            }

            Event::UserEvent(UserEvent::Tray(action)) => match action {
                TrayAction::ToggleShow => {
                    let next = !visible_flag.load(Ordering::Relaxed);
                    manually_hidden = !next;
                    set_window_visible_noactivate(hwnd, &webview, next);
                    visible_flag.store(next, Ordering::Relaxed);
                    if next && !custom_position {
                        let (w, h) = current_size(is_expanded, hud_open);
                        snap_window_top_center(hwnd, w, h, window.scale_factor());
                    }
                }
                TrayAction::ToggleAutoHide => {
                    let next = !auto_hide_flag.load(Ordering::Relaxed);
                    auto_hide_flag.store(next, Ordering::Relaxed);
                    let is_active = last_snapshot.as_ref().map(|s| s.active).unwrap_or(false);
                    let should_show = !manually_hidden && (!next || is_active);
                    set_window_visible_noactivate(hwnd, &webview, should_show);
                    visible_flag.store(should_show, Ordering::Relaxed);
                }
                TrayAction::Recenter => {
                    manually_hidden = false;
                    custom_position = false;
                    set_window_visible_noactivate(hwnd, &webview, true);
                    visible_flag.store(true, Ordering::Relaxed);
                    let (w, h) = current_size(is_expanded, hud_open);
                    snap_window_top_center(hwnd, w, h, window.scale_factor());
                }
                TrayAction::Quit => {
                    *control_flow = ControlFlow::Exit;
                }
            },

            Event::WindowEvent {
                event: WindowEvent::ScaleFactorChanged { scale_factor, .. },
                ..
            } => {
                let (w, h) = current_size(is_expanded, hud_open);
                resize_preserving_center(hwnd, w, h, scale_factor, custom_position);
            }

            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                *control_flow = ControlFlow::Exit;
            }

            _ => {}
        }
    });
}
