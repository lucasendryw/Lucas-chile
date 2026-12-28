"""Voz -> texto (Whisper, no próprio computador) -> acabamento (Claude)."""
import json
import logging
import os
import shutil
import subprocess
from pathlib import Path

PASTA = Path(__file__).resolve().parent
TAXA = 16000  # amostras por segundo que o Whisper espera

PADRAO = {
    "tecla": "F9",
    "modelo_transcricao": "large-v3-turbo",
    "usar_claude": True,
    "modelo_claude": "opus",
    "nomes": [],
}


def ler_config(caminho=PASTA / "config.json"):
    # utf-8-sig: o Bloco de Notas pode gravar uma marca invisível no começo.
    return {**PADRAO, **json.loads(Path(caminho).read_text(encoding="utf-8-sig"))}


class Transcritor:
    def __init__(self, config):
        from faster_whisper import WhisperModel

        self.nomes = ", ".join(config["nomes"])
        opcoes = dict(
            device="cpu",
            compute_type="int8",
            cpu_threads=max(2, min(8, (os.cpu_count() or 4) // 2)),
        )
        try:
            self.modelo = WhisperModel(
                config["modelo_transcricao"], local_files_only=True, **opcoes
            )
        except Exception:  # ainda não foi baixado
            self.modelo = WhisperModel(config["modelo_transcricao"], **opcoes)

    def transcrever(self, audio):
        trechos, _ = self.modelo.transcribe(
            audio,
            language="pt",
            beam_size=5,
            vad_filter=True,  # ignora silêncio, que faz o Whisper inventar texto
            condition_on_previous_text=False,
            hotwords=self.nomes or None,
        )
        return " ".join(t.text.strip() for t in trechos).strip()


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


class Corretor:
    def __init__(self, config):
        self.claude = achar_claude() if config["usar_claude"] else None
        self.modelo = config["modelo_claude"]
        self.nomes = ", ".join(config["nomes"])

    def corrigir(self, texto):
        """Devolve (texto, foi_corrigido). Se o Claude falhar, devolve o original."""
        if not self.claude:
            return texto, False
        pedido = f"<ditado>\n{texto}\n</ditado>"
        if self.nomes:
            pedido += f"\n\nNomes que a pessoa costuma usar, para a grafia: {self.nomes}"
        resposta = self._perguntar(pedido, self.modelo)
        if resposta is None and self.modelo:
            # O plano pode não ter esse modelo: usa o padrão da conta daqui em diante.
            resposta = self._perguntar(pedido, None)
            if resposta is not None:
                self.modelo = None
        if resposta is None:
            return texto, False
        if not parece_correcao(texto, resposta):
            logging.warning("resposta do Claude descartada (tamanho fora do esperado)")
            return texto, False
        return resposta, True

    def _perguntar(self, pedido, modelo):
        comando = [
            self.claude, "-p",
            "--system-prompt-file", str(PASTA / "instrucoes_claude.txt"),
            "--effort", "low",
            "--tools", "",
            "--strict-mcp-config",
            "--setting-sources", "",
            "--disable-slash-commands",
            "--no-session-persistence",
            "--output-format", "json",
        ]
        if modelo:
            comando += ["--model", modelo]
        try:
            r = subprocess.run(
                comando, input=pedido, capture_output=True, text=True,
                encoding="utf-8", errors="replace", timeout=30, cwd=PASTA,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
        except (OSError, subprocess.TimeoutExpired) as erro:
            logging.warning("Claude não respondeu: %s", type(erro).__name__)
            return None
        try:
            dados = json.loads(r.stdout)
            falhou = r.returncode != 0 or dados["is_error"]
            resposta = dados["result"].strip()
        except (ValueError, KeyError, TypeError, AttributeError):
            falhou, resposta = True, ""
        if falhou:  # por exemplo, conta desconectada: o aviso não pode virar mensagem
            logging.warning("Claude falhou (código %s): %s", r.returncode,
                            (resposta or r.stderr.strip())[:300])
            return None
        return resposta
