// BR Code (Pix "copia e cola") — gerado no cliente, sem backend.
// Formato EMV® QRCPS-MPM: payload com campo 54 = valor e62 = txid.
// Especificação: Manual do BR Code (BACEN) + EMV® Payment System Specification.

export interface PixPayload {
  chave: string;   // chave Pix estática (telefone, e-mail, CPF/CNPJ ou EVP)
  valor: number;   // em reais (ex.: 169.99)
  nome: string;    // nome do recebedor (máx. 25)
  cidade: string;  // cidade (máx. 15)
  txid: string;    // identificador da cobrança (máx.25, [a-zA-Z0-9])
}

/** CRC16-CCITT (0xFFFF) — obrigatório no final do BR Code */
function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Monta um campo EMV: id(2) + tamanho(2) + valor */
const campo = (id: string, valor: string) =>
  `${id}${String(valor.length).padStart(2, '0')}${valor}`;

/** Valor em BRL com2 casas e ponto decimal (formato EMV) */
const fmtValor = (v: number) =>
  v.toFixed(2).replace('.', '.');

/** Normaliza txid: só [a-zA-Z0-9], máx.25 */
const fmtTxid = (t: string) =>
  t.replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || 'TXID';

/**
 * Gera a string do BR Code (Pix copia-e-cola) com valor preenchido.
 * Lança erro se faltar chave.
 */
export function gerarPix({
  chave,
  valor,
  nome,
  cidade,
  txid,
}: PixPayload): string {
  const k = chave.trim();
  if (!k) throw new Error('Chave Pix não configurada no painel.');
  if (!(valor > 0)) throw new Error('Valor deve ser maior que zero.');

  const merchantAccount = campo('00', 'br.gov.bcb.pix') + campo('01', k);
  let payload =
    '000201' + // GUI: BR Code
    campo('26', merchantAccount) + // conta do recebedor
    campo('52', '0000') + // MCC: não informado
    campo('53', '986') + // moeda: BRL
    campo('54', fmtValor(valor)) + // VALOR
    campo('58', 'BR') +
    campo('59', nome.trim().slice(0, 25) || 'RECEBEDOR') +
    campo('60', cidade.trim().slice(0, 15) || 'SAO PAULO') +
    campo('62', campo('05', fmtTxid(txid))) + // txid
    '6304'; // CRC16 vem aqui

  payload += crc16(payload);
  return payload;
}

/** Exemplo de txid curto e único por cobrança */
export const novoTxid = (prefixo: string) =>
  `${prefixo}${Date.now().toString(36).toUpperCase()}`
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 25);
