// Single-threaded browser bridge. JS copies each result before the next call.
use super::*;
use std::cell::RefCell;
thread_local! {static BUFFER: RefCell<Vec<u8>>=const {RefCell::new(Vec::new())};}
#[unsafe(no_mangle)]
pub extern "C" fn input(size: usize) -> *mut u8 {
    BUFFER.with_borrow_mut(|b| {
        b.resize(size, 0);
        b.as_mut_ptr()
    })
}
#[derive(Deserialize)]
struct Call {
    state: Option<Workspace>,
    request: Option<Request>,
}
fn compute(bytes: &[u8]) -> Result<Value> {
    let call: Call = serde_json::from_slice(bytes).map_err(|_| "データを読み込めません")?;
    let mut s = call.state.unwrap_or_else(Workspace::seed);
    let message = if let Some(req) = call.request {
        s.apply(req, None)?
    } else {
        String::new()
    };
    Ok(json!({"state":s,"view":s.view(false),"message":message}))
}
#[unsafe(no_mangle)]
pub extern "C" fn run() -> usize {
    BUFFER.with_borrow_mut(|b| {
        let v = compute(b).unwrap_or_else(|e| json!({"error":e}));
        *b = serde_json::to_vec(&v).unwrap();
        b.len()
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn output() -> *const u8 {
    BUFFER.with_borrow(|b| b.as_ptr())
}
