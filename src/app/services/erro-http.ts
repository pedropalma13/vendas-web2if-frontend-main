import { HttpErrorResponse } from '@angular/common/http';

/** Converte um erro HTTP do backend numa mensagem curta para o usuário. */
export function mensagemDeErro(erro: unknown, padrao: string): string {
  if (!(erro instanceof HttpErrorResponse)) {
    return padrao;
  }
  if (erro.status === 0 || erro.status === 502 || erro.status === 504) {
    return 'Não foi possível conectar ao backend. Ele está rodando na porta 8085?';
  }
  const corpo = erro.error;
  if (corpo && typeof corpo === 'object') {
    const detalhe = corpo.detail ?? corpo.message;
    if (typeof detalhe === 'string' && detalhe.trim() && !detalhe.startsWith('Failed to')) {
      return detalhe;
    }
  }
  if (erro.status === 400) {
    return `${padrao} Verifique os dados informados.`;
  }
  return `${padrao} (erro ${erro.status})`;
}
