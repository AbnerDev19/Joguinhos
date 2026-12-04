import qrcode from 'qrcode-generator';

export function drawInviteQr(address: string): HTMLCanvasElement {
  const qr = qrcode(0, 'M');
  qr.addData(address);
  qr.make();

  const modules = qr.getModuleCount();
  const margin = 4;
  const pixelSize = 6;
  const canvas = document.createElement('canvas');
  canvas.className = 'invite-qr';
  canvas.width = canvas.height = (modules + margin * 2) * pixelSize;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'QR Code para entrar na sala pelo Wi-Fi');
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#000';
  for (let row = 0; row < modules; row++) {
    for (let column = 0; column < modules; column++) {
      if (qr.isDark(row, column)) context.fillRect((column + margin) * pixelSize, (row + margin) * pixelSize, pixelSize, pixelSize);
    }
  }
  return canvas;
}
