/**
 * Reduz uma foto no próprio navegador antes do envio. A foto da câmera do celular tem 3–8 MB; numa
 * rede móvel o envio levava dezenas de segundos por foto. O backend nunca guarda mais que 2048px de
 * largura (`Armazenamento:TamanhosPx`), então mandar a foto já nesse tamanho não muda o resultado —
 * só chega em uma fração do tempo (tipicamente 0,5–1 MB).
 *
 * - Respeita a orientação da câmera (o `<img>` dos navegadores atuais já aplica o EXIF).
 * - Sai em JPEG (o único formato que todo navegador codifica no `canvas`; o Safari não gera WebP).
 *   Fundo branco para PNG com transparência.
 * - Sem metadados (o `canvas` não leva EXIF/GPS) — o backend já os removia.
 * - GIF fica como está (pode ser animado). Arquivo pequeno também.
 * - Qualquer falha (formato que o navegador não abre, pouca memória) devolve o **original**: o
 *   backend continua aceitando e reduzindo, só demora mais.
 */
export async function reduzirImagem(
  arquivo: File,
  larguraMaxima = LARGURA_MAXIMA,
  qualidade = QUALIDADE_JPEG,
): Promise<File> {
  if (arquivo.type === 'image/gif' || arquivo.size <= TAMANHO_SEM_REDUCAO) {
    return arquivo;
  }

  const url = URL.createObjectURL(arquivo);
  try {
    const imagem = new Image();
    imagem.src = url;
    await imagem.decode();

    const escala = Math.min(1, larguraMaxima / imagem.naturalWidth);
    const largura = Math.round(imagem.naturalWidth * escala);
    const altura = Math.round(imagem.naturalHeight * escala);
    if (largura * altura > MAXIMO_PIXELS_CANVAS) {
      return arquivo;
    }

    const canvas = document.createElement('canvas');
    canvas.width = largura;
    canvas.height = altura;
    const contexto = canvas.getContext('2d');
    if (!contexto) {
      return arquivo;
    }
    contexto.fillStyle = '#fff';
    contexto.fillRect(0, 0, largura, altura);
    contexto.imageSmoothingQuality = 'high';
    contexto.drawImage(imagem, 0, 0, largura, altura);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', qualidade),
    );
    // Só vale a pena se ficou menor (foto já leve e pequena pode crescer ao recodificar)
    if (!blob || blob.size >= arquivo.size) {
      return arquivo;
    }
    const nome = arquivo.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], nome, { type: 'image/jpeg', lastModified: arquivo.lastModified });
  } catch {
    return arquivo;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** A maior largura que o backend guarda — mandar mais que isso é banda jogada fora. */
const LARGURA_MAXIMA = 2048;

/** Alta o bastante para não se notar a recompressão do backend (WebP 85). */
const QUALIDADE_JPEG = 0.9;

/** Abaixo disso o ganho não compensa decodificar a foto. */
const TAMANHO_SEM_REDUCAO = 1024 * 1024;

/** O Safari do iPhone recusa canvas acima de ~16,7 milhões de pixels. */
const MAXIMO_PIXELS_CANVAS = 16_000_000;
