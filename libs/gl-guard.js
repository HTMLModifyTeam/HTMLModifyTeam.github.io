// 휴대폰이 그래픽을 끊었다가 끝내 돌려주지 않을 때: 빈 화면으로 두지 않고 다시 여는 단추를 띄운다.
export function glGuard(canvas, label) {
  let lost = false, button = null;
  const show = () => {
    if (!lost || button || document.hidden) return;
    button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:99;min-height:52px;padding:12px 30px;border:3px solid #1f1a24;border-radius:12px;background:#fff;color:#1f1a24;box-shadow:0 4px 0 #1f1a24;font:900 18px/1.2 system-ui,sans-serif;pointer-events:auto;cursor:pointer';
    button.onclick = () => location.reload();
    document.body.append(button);
  };

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    setTimeout(show, 3000);
  });

  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    button?.remove();
    button = null;
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) setTimeout(show, 1500);
  });
}