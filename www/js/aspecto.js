// Tema claro u oscuro. Se carga en el <head>, suelto y antes que los estilos, para que
// la página se pinte desde el principio con el tema elegido y no haya un parpadeo.
(() => {
  const CLAVE = 'al-tanto-tema';
  const FONDOS = { claro: '#ffffff', oscuro: '#000000' };
  const sistemaOscuro = matchMedia('(prefers-color-scheme: dark)');

  const temaDelSistema = () => (sistemaOscuro.matches ? 'oscuro' : 'claro');
  const contrario = (tema) => (tema === 'claro' ? 'oscuro' : 'claro');

  // El navegador puede tener bloqueado el almacenamiento: entonces la elección vale solo para esta visita.
  function leerElegido() {
    try {
      const guardado = localStorage.getItem(CLAVE);
      return guardado in FONDOS ? guardado : null;
    } catch {
      return null;
    }
  }

  function guardarElegido(tema) {
    try {
      if (tema) localStorage.setItem(CLAVE, tema);
      else localStorage.removeItem(CLAVE);
    } catch { /* No pasa nada: se pierde al cerrar la página. */ }
  }

  let elegido = leerElegido();

  function aplicar() {
    if (elegido) document.documentElement.dataset.tema = elegido;
    else delete document.documentElement.dataset.tema;

    const actual = elegido ?? temaDelSistema();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FONDOS[actual]);
    document.querySelector('#cambiar-tema')?.setAttribute('aria-label', `Cambiar a tema ${contrario(actual)}`);
  }

  function cambiar() {
    const nuevo = contrario(elegido ?? temaDelSistema());
    // Si coincide con el del sistema no se guarda nada, y la página vuelve a seguirlo.
    elegido = nuevo === temaDelSistema() ? null : nuevo;
    guardarElegido(elegido);
    aplicar();
  }

  aplicar();
  sistemaOscuro.addEventListener('change', aplicar);
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('#cambiar-tema').addEventListener('click', cambiar);
    aplicar();
  });
})();
