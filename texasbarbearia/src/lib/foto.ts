// Mini fotos dos serviços — reduz pra tamanho de miniatura antes de salvar
// (dataURL no localStorage; sem isso a cota de 5MB estoura rápido).

/**
 * Converte o arquivo escolhido numa miniatura JPEG (maxW px de largura).
 * Uso: input[type=file] → miniFoto(file) → salva em Servico.foto.
 */
export function miniFoto(file: File, maxW = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Escolha um arquivo de imagem.'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const escala = Math.min(1, maxW / img.width || 1);
        const w = Math.max(1, Math.round(img.width * escala));
        const h = Math.max(1, Math.round(img.height * escala));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('Canvas indisponível.');
        // fundo preto (tema da casa) caso a imagem tenha transparência
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.75));
      } catch (e) {
        reject(e instanceof Error ? e : new Error('Falha ao processar a imagem.'));
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não consegui ler essa imagem.'));
    };
    img.src = url;
  });
}
