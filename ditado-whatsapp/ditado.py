"""Ditado para o WhatsApp do Windows.

F9 começa a ouvir e mostra a fala ao vivo; F9 de novo para. O texto corrigido
aparece na caixa de mensagem do WhatsApp; nada é enviado sozinho.
"""
import logging
import os
import queue
import sys
import threading
import time

import texto
from texto import PASTA, TAXA

LIMITE = 10 * 60  # segundos; evita gravar para sempre se a pessoa esquecer

CORES = {"gravando": "#c62828", "ocupado": "#1f2c34", "aviso": "#8a5300"}
FORA_DA_TELA = "+-32000+-32000"


class Gravador:
    def __init__(self):
        self.fluxo, self.partes = None, []

    def comecar(self):
        import sounddevice as sd

        self.partes = []
        self.fluxo = sd.InputStream(samplerate=TAXA, channels=1, dtype="float32",
                                    callback=lambda dados, *_: self.partes.append(dados.copy()))
        self.fluxo.start()

    def ate_agora(self):
        import numpy as np

        partes = list(self.partes)
        return np.concatenate(partes)[:, 0] if partes else np.zeros(0, "float32")

    def parar(self):
        fluxo, self.fluxo = self.fluxo, None
        fluxo.stop()
        fluxo.close()


class App:
    """Fica invisível até a tecla ser apertada; mostra a fala ao vivo e some no fim."""

    def __init__(self, config, colar, gravador=None):
        import tkinter as tk

        self.config, self.colar = config, colar
        self.tecla = config["tecla"].strip().upper()
        self.gravador = gravador or Gravador()
        self.fila = queue.Queue()  # só o fio principal mexe na tela
        self.estado, self.inicio, self.sumir = "carregando", 0, None
        self.terminou = threading.Event()

        self.raiz = tk.Tk()
        self.raiz.title("Ditado WhatsApp")
        self.raiz.overrideredirect(True)
        self.raiz.attributes("-topmost", True)
        # Esconder é mandar para fora da tela: reabrir a janela roubaria o cursor do WhatsApp.
        self.raiz.geometry(FORA_DA_TELA)
        self.rotulo = tk.Label(self.raiz, fg="white", font=("Segoe UI", 11), padx=16, pady=8,
                               wraplength=460, justify="left", cursor="hand2")
        self.rotulo.pack()
        self.rotulo.bind("<Button-1>", lambda _: self.alternar())
        menu = tk.Menu(self.raiz, tearoff=0)
        menu.add_command(label="Fechar o ditado", command=self.raiz.destroy)
        self.rotulo.bind("<Button-3>", lambda e: menu.tk_popup(e.x_root, e.y_root))

        threading.Thread(target=self.carregar, daemon=True).start()
        self.raiz.after(50, self.atender)

    # ---- tela ----
    def mostrar(self, frase, cor, segundos=None):
        """Aparece no alto da tela, longe da caixa de mensagem."""
        if self.sumir:
            self.raiz.after_cancel(self.sumir)
            self.sumir = None
        self.rotulo.config(text=frase, bg=CORES[cor])
        self.raiz.update_idletasks()
        largura, altura = self.raiz.winfo_reqwidth(), self.raiz.winfo_reqheight()
        x = (self.raiz.winfo_screenwidth() - largura) // 2
        self.raiz.geometry(f"{largura}x{altura}+{x}+8")
        if segundos:
            self.sumir = self.raiz.after(segundos * 1000, self.esconder)

    def esconder(self):
        self.sumir = None
        self.raiz.geometry(FORA_DA_TELA)

    def ao_vivo(self, fala):
        if self.estado == "gravando":
            fim = fala if len(fala) <= 150 else "…" + fala[-150:].split(" ", 1)[-1]
            self.mostrar(f"●  {fim or 'Pode falar…'}", "gravando")

    def carregou(self):
        self.estado = "pronto"
        self.mostrar(f"Ditado ligado. Aperte {self.tecla} para falar.", "ocupado", 4)

    def concluir(self, aviso=None):
        self.estado = "pronto"
        if aviso:
            self.mostrar(aviso, "aviso", 6)
        else:
            self.esconder()

    def atender(self):
        while not self.fila.empty():
            funcao, args = self.fila.get()
            funcao(*args)
        if self.estado == "gravando" and time.monotonic() - self.inicio > LIMITE:
            self.alternar()
        self.raiz.after(50, self.atender)

    def pedir(self, funcao, *args):
        self.fila.put((funcao, args))

    # ---- gravação ----
    def alternar(self):
        if self.estado == "carregando":
            self.mostrar("Ainda carregando, só um instante…", "ocupado", 3)
        elif self.estado == "pronto":
            try:
                self.gravador.comecar()
            except Exception:
                logging.exception("microfone")
                return self.concluir("Não consegui abrir o microfone. Veja a permissão no Windows.")
            self.estado, self.inicio = "gravando", time.monotonic()
            self.terminou.clear()
            self.ao_vivo("")
            threading.Thread(target=self.processar, daemon=True).start()
        elif self.estado == "gravando":
            self.estado = "ocupado"
            self.mostrar("Corrigindo…", "ocupado")
            self.terminou.set()

    # ---- trabalho pesado, fora do fio da tela ----
    def carregar(self):
        try:
            self.transcritor = texto.Transcritor()
            self.corretor = texto.Corretor(self.config)
            self.pedir(self.carregou)
        except Exception:
            logging.exception("carregar")
            self.pedir(self.mostrar, "O ditado não carregou. Rode o instalar.bat de novo.",
                       "aviso", 10)

    def processar(self):
        conversa = None
        try:
            conversa = self.corretor.abrir()
            vivo = texto.AoVivo(self.transcritor.transcrever)
            while not self.terminou.wait(0.3):
                self.pedir(self.ao_vivo, vivo.atualizar(self.gravador.ate_agora()))
            self.gravador.parar()
            bruto = vivo.atualizar(self.gravador.ate_agora())
            if not bruto:
                return self.pedir(self.concluir, "Não ouvi nada. Tente de novo.")
            final, corrigido = self.corretor.corrigir(bruto, conversa)
            resultado = self.colar(final)
            if resultado == "sem_whatsapp":
                aviso = "Abra o WhatsApp e aperte Ctrl+V: o texto está copiado."
            elif resultado == "sem_foco":
                aviso = "Clique na caixa de mensagem e aperte Ctrl+V."
            elif not corrigido and self.config["usar_claude"]:
                aviso = "Texto pronto, mas sem a revisão do Claude. Confira com atenção."
            else:
                aviso = None
            self.pedir(self.concluir, aviso)
        except Exception:
            logging.exception("processar")
            if self.gravador.fluxo:
                self.gravador.parar()
            self.pedir(self.concluir, "Algo deu errado. Tente de novo.")
        finally:
            if conversa:
                conversa.fechar()


def preparar():
    """Usado pelo instalador: baixa o modelo e confere se tudo funciona."""
    import numpy as np
    import sounddevice as sd

    texto.Transcritor().transcrever(np.zeros(TAXA, "float32"))
    try:
        print("Microfone:", sd.query_devices(kind="input")["name"])
    except Exception:
        print("AVISO: nenhum microfone encontrado. Conecte um antes de usar.")


def main():
    os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
    if "--preparar" in sys.argv:
        return preparar()

    # O log guarda só erros, nunca o conteúdo das mensagens.
    logging.basicConfig(filename=PASTA / "ditado.log", level=logging.WARNING, encoding="utf-8",
                        format="%(asctime)s %(levelname)s %(message)s")
    if sys.stderr is None:  # pythonw não tem console, e algumas bibliotecas escrevem nele
        sys.stdout = sys.stderr = open(os.devnull, "w", encoding="utf-8")

    import janela

    if not janela.primeira_copia():
        return janela.avisar("O ditado já está ligado. Aperte a tecla de falar (F9).")
    try:
        config = texto.ler_config()
    except ValueError as erro:
        return janela.avisar(f"O config.json tem um erro de digitação:\n{erro}")
    app = App(config, janela.colar_no_whatsapp)
    app.raiz.update()
    janela.nao_roubar_foco(app.raiz.winfo_id())
    janela.ouvir_tecla(config["tecla"], lambda: app.pedir(app.alternar), janela.avisar)
    app.raiz.mainloop()


if __name__ == "__main__":
    main()
