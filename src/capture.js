// Exporta únicamente el contenido visible de esta aplicación, sin interfaz del navegador.
// La biblioteca se carga al pulsar el botón; el modo normal no descarga ese módulo.
export async function captureView(page) {
  if (document.fonts?.ready) await document.fonts.ready;
  const { default: html2canvas } = await import('html2canvas');
  const viewport = {
    x: window.scrollX,
    y: window.scrollY,
    width: window.innerWidth,
    height: window.innerHeight
  };
  const capturedPage = document.querySelector('main h1')?.textContent || page;
  const canvas = await html2canvas(document.body, {
    ...viewport,
    windowWidth: viewport.width,
    windowHeight: viewport.height,
    scrollX: viewport.x,
    scrollY: viewport.y,
    // Un píxel del archivo por píxel CSS: conserva las coordenadas del recorrido.
    scale: 1,
    backgroundColor: '#f4f6f1',
    logging: false,
    allowTaint: false,
    useCORS: false,
    onclone(clone) {
      const style = clone.createElement('style');
      style.textContent = '*{animation:none!important;transition:none!important;caret-color:transparent!important}';
      clone.head.appendChild(style);
      // html2canvas dibuja textarea sin ajuste de líneas. Sólo en la copia visual,
      // sustituirlo por texto DOM conserva notas multilínea y su desplazamiento.
      clone.querySelectorAll('textarea').forEach(field => {
        const computed = clone.defaultView.getComputedStyle(field);
        const bounds = field.getBoundingClientRect();
        const box = clone.createElement('div');
        for (const property of computed) box.style.setProperty(property, computed.getPropertyValue(property));
        Object.assign(box.style, {width:`${bounds.width}px`,height:`${bounds.height}px`,boxSizing:'border-box',overflow:'hidden',resize:'none',display:'block'});
        const text = clone.createElement('div');
        Object.assign(text.style, {whiteSpace:'pre-wrap',overflowWrap:'break-word',width:`${Math.max(0,field.clientWidth-parseFloat(computed.paddingLeft)-parseFloat(computed.paddingRight))}px`,transform:`translate(${-field.scrollLeft}px, ${-field.scrollTop}px)`});
        text.textContent = field.value || field.placeholder || '';
        if (!field.value) text.style.color = clone.defaultView.getComputedStyle(field,'::placeholder').color;
        box.appendChild(text);
        field.replaceWith(box);
      });
    }
  });
  const blob = await new Promise((resolve, reject) => canvas.toBlob(
    result => result ? resolve(result) : reject(new Error('No fue posible generar el archivo PNG.')),
    'image/png'
  ));
  const now = new Date();
  const timestamp = [now.getFullYear(), ...[now.getMonth() + 1, now.getDate()]
    .map(value => String(value).padStart(2, '0'))].join('-') + '_' +
    [now.getHours(), now.getMinutes(), now.getSeconds()].map(value => String(value).padStart(2, '0')).join('-');
  const viewName = String(capturedPage).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `CNA_${viewName}_${timestamp}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return { width: canvas.width, height: canvas.height };
}
