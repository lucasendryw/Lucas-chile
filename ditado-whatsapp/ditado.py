"""Ditado para o WhatsApp do Windows.

F9 começa a gravar, F9 de novo para. O texto corrigido aparece na caixa de
mensagem do WhatsApp; nada é enviado sozinho.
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

CORES = {"pronto": "#1f2c34", "gravando": "#c62828", "ocupado": "#1f2c34",
         "ok": "#00795c", "aviso": "#8a5300"}


class Gravador:
    def __init__(self):
        self.fluxo, self.partes = None, []

    def comecar(self):
        import sounddevice as sd

        self.partes = []
        self.fluxo = sd.InputStream(samplerate=TAXA, channels=1, dtype="float32",
                                    callback=lambda dados, *_: self.partes.append(dados.copy()))
        self.fluxo.start()

    def parar(self):
        import numpy as np

        fluxo, self.fluxo = self.fluxo, None
        fluxo.stop()
        fluxo.close()
        return np.concatenate(self.partes)[:, 0] if self.partes else np.zeros(0, "float32")


class App:
    def __init__(self, config, colar, gravador=None):
        import tkinter as tk

        self.config, self.colar = config, colar
        self.tecla = config["tecla"].strip().upper()
        self.gravador = gravador or Gravador()
        self.fila = queue.Queue()  # só o fio principal mexe na tela
        self.estado, self.inicio, self.volta = "carregando", 0, None

        self.raiz = tk.Tk()
        self.raiz.title("Ditado WhatsApp")
        self.raiz.overrideredirect(True)
        self.raiz.attributes("-topmost", True)
        self.rotulo = tk.Label(self.raiz, fg="white", font=("Segoe UI", 11), padx=18, pady=9,
                               cursor="hand2")
        self.rotulo.pack()
        self.rotulo.bind("<Button-1>", lambda _: self.alternar())
        menu = tk.Menu(self.raiz, tearoff=0)
        menu.add_command(label="Fechar o ditado", command=self.raiz.destroy)
        self.rotulo.bind("<Button-3>", lambda e: menu.tk_popup(e.x_root, e.y_root))

        self.mostrar("Carregando…", "ocupado")
        threading.Thread(target=self.carregar, daemon=True).start()
        self.raiz.after(50, self.atender)

    # ---- tela ----
    def mostrar(self, frase, cor):
        self.rotulo.config(text=frase, bg=CORES[cor])
        self.raiz.config(bg=CORES[cor])
        self.raiz.update_idletasks()
        largura, altura = self.raiz.winfo_reqwidth(), self.raiz.winfo_reqheight()
        x = (self.raiz.winfo_screenwidth() - largura) // 2
        self.raiz.geometry(f"{largura}x{altura}+{x}+{self.raiz.winfo_screenheight() - altura - 60}")

    def descansar(self):
        self.estado, self.volta = "pronto", None
        self.mostrar(f"{self.tecla} para falar", "pronto")

    def concluir(self, frase, cor, segundos=3):
        """Mostra o resultado; já aceita gravar de novo."""
        self.estado = "pronto"
        self.mostrar(frase, cor)
        self.volta = self.raiz.after(segundos * 1000, self.descansar)

    def atender(self):
        while not self.fila.empty():
            funcao, args = self.fila.get()
            funcao(*args)
        if self.estado == "gravando":
            s = int(time.monotonic() - self.inicio)
            self.mostrar(f"● Gravando {s // 60}:{s % 60:02d}   {self.tecla} para terminar", "gravando")
            if s >= LIMITE:
                self.alternar()
        self.raiz.after(50, self.atender)

    def pedir(self, funcao, *args):
        self.fila.put((funcao, args))

    # ---- gravação ----
    def alternar(self):
        if self.estado == "pronto":
            if self.volta:
                self.raiz.after_cancel(self.volta)
                self.volta = None
            try:
                self.gravador.comecar()
            except Exception:
                logging.exception("microfone")
                return self.concluir("Não consegui abrir o microfone. Veja a permissão no Windows.",
                                     "aviso", 6)
            self.estado, self.inicio = "gravando", time.monotonic()
        elif self.estado == "gravando":
            self.estado = "ocupado"
            self.mostrar("Transcrevendo…", "ocupado")
            threading.Thread(target=self.processar, daemon=True).start()

    # ---- trabalho pesado, fora do fio da tela ----
    def carregar(self):
        try:
            self.transcritor = texto.Transcritor(self.config)
            self.corretor = texto.Corretor(self.config)
            self.pedir(self.descansar)
        except Exception:
            logging.exception("carregar")
            self.pedir(self.mostrar, "Não consegui carregar. Rode o instalar.bat de novo.", "aviso")

    def processar(self):
        try:
            audio = self.gravador.parar()
            bruto = self.transcritor.transcrever(audio) if len(audio) > TAXA // 3 else ""
            if not bruto:
                return self.pedir(self.concluir, "Não ouvi nada. Tente de novo.", "aviso")
            self.pedir(self.mostrar, "Corrigindo…", "ocupado")
            final, corrigido = self.corretor.corrigir(bruto)
            resultado = self.colar(final)
            if resultado == "sem_whatsapp":
                aviso = "Abra o WhatsApp e aperte Ctrl+V: o texto está copiado."
            elif resultado == "sem_foco":
                aviso = "Clique na caixa de mensagem e aperte Ctrl+V."
            elif not corrigido and self.config["usar_claude"]:
                aviso = "Texto pronto, mas sem a revisão do Claude. Confira com atenção."
            else:
                return self.pedir(self.concluir, "Pronto! Confira e envie.", "ok")
            self.pedir(self.concluir, aviso, "aviso", 7)
        except Exception:
            logging.exception("processar")
            self.pedir(self.concluir, "Algo deu errado. Tente de novo.", "aviso", 5)


def preparar():
    """Usado pelo instalador: baixa o modelo e confere se tudo funciona."""
    import numpy as np
    import sounddevice as sd

    config = texto.ler_config()
    texto.Transcritor(config).transcrever(np.zeros(TAXA, "float32"))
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
        return janela.avisar("O ditado já está aberto: procure a plaquinha na parte de baixo da tela.")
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
