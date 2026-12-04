import type { AssuntoCarregado } from "../../shared/api";
import type { Progresso } from "../../shared/schemas";

type Opcoes = {
  buscar: () => Promise<AssuntoCarregado>;
  gravar: (p: Progresso) => Promise<void>;
  aoMudar: (a: AssuntoCarregado) => void;
  aoErro: (mensagem: string) => void;
};

/**
 * Mantém o assunto carregado em sincronia com o servidor, sem perder progresso:
 * - gravações saem uma de cada vez, na ordem em que foram feitas;
 * - uma recarga que começou antes de uma gravação (ou durante) não substitui o progresso local;
 * - depois de `descartar()`, respostas atrasadas são ignoradas (troca de assunto).
 */
export function criarSincronizador({ buscar, gravar, aoMudar, aoErro }: Opcoes) {
  let atual: AssuntoCarregado | null = null;
  let iniciadas = 0; // gravações iniciadas desde sempre
  let emAndamento = 0; // gravações ainda não terminadas
  let fila: Promise<void> = Promise.resolve();
  let descartado = false;

  const definir = (a: AssuntoCarregado) => {
    atual = a;
    aoMudar(a);
  };

  async function recarregar(): Promise<void> {
    const marca = iniciadas;
    const a = await buscar();
    if (descartado) return;
    const houveGravacao = iniciadas !== marca || emAndamento > 0;
    definir(houveGravacao && atual ? { ...a, progresso: atual.progresso } : a);
  }

  function salvar(p: Progresso): Promise<void> {
    if (descartado || !atual) return Promise.resolve();
    if (atual.progressoBloqueado) {
      aoErro("O progresso não foi salvo: progresso.json está com erro. Corrija o arquivo e recarregue.");
      return Promise.resolve();
    }
    definir({ ...atual, progresso: p });
    iniciadas++;
    emAndamento++;
    const esta = fila.then(async () => {
      try {
        await gravar(p);
      } catch (e) {
        if (!descartado) {
          aoErro(`O progresso não foi salvo: ${(e as Error).message}`);
          emAndamento--;
          // O disco é a verdade depois de uma falha.
          const marca = iniciadas;
          await buscar()
            .then((a) => {
              if (!descartado && iniciadas === marca) definir(a);
            })
            .catch(() => {});
          return;
        }
      }
      emAndamento--;
    });
    fila = esta.catch(() => {});
    return esta;
  }

  return {
    recarregar,
    salvar,
    mudar: (f: (p: Progresso) => Progresso) => (atual ? salvar(f(atual.progresso)) : Promise.resolve()),
    atual: () => atual,
    descartar: () => {
      descartado = true;
    },
  };
}
