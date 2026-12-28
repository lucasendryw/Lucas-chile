"""Voz -> texto (no próprio computador, enquanto a pessoa fala) -> acabamento (Claude)."""
import json
import logging
import os
import shutil
import subprocess
import threading
from pathlib import Path

PASTA = Path(__file__).resolve().parent
TAXA = 16000  # amostras por segundo que o modelo espera
MODELO = "nemo-parakeet-tdt-0.6b-v3"

PADRAO = {"tecla": "F9", "usar_claude": True, "modelo_claude": "opus", "nomes": []}


def ler_config(caminho=PASTA / "config.json"):
    # utf-8-sig: o Bloco de Notas pode gravar uma marca invisível no começo.
    return {**PADRAO, **json.loads(Path(caminho).read_text(encoding="utf-8-sig"))}


class Transcritor:
    def __init__(self):
        import onnx_asr
        import onnxruntime

        opcoes = onnxruntime.SessionOptions()
        # Metade dos núcleos: ele trabalha durante a fala e não pode travar o resto.
        opcoes.intra_op_num_threads = max(2, min(4, (os.cpu_count() or 4) // 2))
        self.modelo = onnx_asr.load_model(MODELO, quantization="int8", sess_options=opcoes,
                                          providers=["CPUExecutionProvider"])

    def transcrever(self, audio):
        if len(audio) < TAXA // 3:
            return ""
        return self.modelo.recognize(audio, sample_rate=TAXA).strip()


class AoVivo:
    """Transcreve um áudio que ainda está crescendo.

    O trecho recente é refeito a cada chamada. Quando ele fica longo, é cortado na
    pausa mais silenciosa e a parte de trás não é mais refeita, então o tempo de
    resposta não aumenta com o tamanho da mensagem.
    """

    TRECHO = 15 * TAXA

    def __init__(self, transcrever):
        self.transcrever, self.fixo, self.base = transcrever, [], 0

    def atualizar(self, audio):
        while len(audio) - self.base > self.TRECHO:
            corte = self.base + self.pausa(audio[self.base:self.base + self.TRECHO])
            self.fixo.append(self.transcrever(audio[self.base:corte]))
            self.base = corte
        return " ".join(t for t in [*self.fixo, self.transcrever(audio[self.base:])] if t)

    @staticmethod
    def pausa(trecho):
        """Posição do meio segundo mais silencioso, na segunda metade do trecho."""
        import numpy as np

        janela = TAXA // 10
        blocos = trecho[: len(trecho) // janela * janela].reshape(-1, janela)
        energia = np.convolve((blocos ** 2).mean(axis=1), np.ones(5), "valid")
        meio = len(energia) // 2
        return int((meio + energia[meio:].argmin() + 2.5) * janela)


def achar_claude():
    achado = shutil.which("claude")
    if achado:
        return achado
    local = Path.home() / ".local" / "bin" / "claude.exe"
    return str(local) if local.exists() else None


def parece_correcao(original, corrigido):
    """Recusa resposta vazia, cortada, ou que virou conversa em vez de correção."""
    if not corrigido:
        return False
    if len(original) < 40:
        return len(corrigido) <= len(original) + 40
    return 0.3 * len(original) <= len(corrigido) <= 1.5 * len(original) + 20


class Conversa:
    """Um Claude já aberto à espera do texto; abrir antes esconde a demora de ligar."""

    def __init__(self, claude, modelo):
        comando = [
            claude, "-p",
            "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
            "--system-prompt-file", str(PASTA / "instrucoes_claude.txt"),
            "--effort", "low",
            "--tools", "",
            "--strict-mcp-config",
            "--setting-sources", "",
            "--disable-slash-commands",
            "--no-session-persistence",
        ]
        if modelo:
            comando += ["--model", modelo]
        self.processo = subprocess.Popen(
            comando, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            text=True, encoding="utf-8", errors="replace", cwd=PASTA,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )

    def fechar(self):
        self.processo.kill()

    def perguntar(self, pedido, limite=15):
        """Devolve a resposta, ou None se algo falhou."""
        relogio = threading.Timer(limite, self.fechar)
        relogio.start()
        partes = []
        try:
            mensagem = {"type": "user", "message": {"role": "user", "content": pedido}}
            self.processo.stdin.write(json.dumps(mensagem) + "\n")
            self.processo.stdin.flush()
            for linha in self.processo.stdout:
                evento = json.loads(linha)
                tipo = evento.get("type")
                if tipo == "assistant":
                    # Conta desconectada, modelo indisponível etc. chegam como uma falsa
                    # resposta; esse aviso não pode virar mensagem de WhatsApp.
                    if evento.get("error") or evento["message"].get("model") == "<synthetic>":
                        logging.warning("Claude falhou: %s", evento.get("error"))
                        return None
                    partes += [b["text"] for b in evento["message"]["content"]
                               if b["type"] == "text"]
                elif tipo == "result":
                    return None if evento.get("is_error") else "".join(partes).strip() or None
                elif (tipo == "stream_event" and partes
                      and evento.get("event", {}).get("type") == "message_stop"):
                    return "".join(partes).strip()  # o "result" ainda levaria segundos
            logging.warning("Claude encerrou sem responder")
        except (OSError, ValueError, KeyError, TypeError) as erro:
            logging.warning("Claude não respondeu: %s", type(erro).__name__)
        finally:
            relogio.cancel()
            self.fechar()
        return None


class Corretor:
    def __init__(self, config):
        self.claude = achar_claude() if config["usar_claude"] else None
        self.modelo = config["modelo_claude"]
        self.nomes = ", ".join(config["nomes"])

    def abrir(self):
        """Deixa um Claude pronto. Chame quando a pessoa começar a falar."""
        if not self.claude:
            return None
        try:
            return Conversa(self.claude, self.modelo)
        except OSError as erro:
            logging.warning("Claude não abriu: %s", type(erro).__name__)
            return None

    def corrigir(self, texto, conversa):
        """Devolve (texto, foi_corrigido). Se o Claude falhar, devolve o original."""
        if not conversa:
            return texto, False
        pedido = f"<ditado>\n{texto}\n</ditado>"
        if self.nomes:
            pedido += f"\n\nNomes que a pessoa costuma usar, para a grafia: {self.nomes}"
        resposta = conversa.perguntar(pedido)
        if resposta is None and self.modelo:
            # O plano pode não ter esse modelo: tenta o padrão da conta.
            modelo, self.modelo = self.modelo, None
            conversa = self.abrir()
            resposta = conversa.perguntar(pedido) if conversa else None
            if resposta is None:
                self.modelo = modelo
        if resposta is None:
            return texto, False
        if not parece_correcao(texto, resposta):
            logging.warning("resposta do Claude descartada (tamanho fora do esperado)")
            return texto, False
        return resposta, True
