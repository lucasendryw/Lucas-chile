"""Conversa com o Windows: tecla global, área de transferência e janela do WhatsApp."""
import ctypes
import os
import re
import threading
import time
from ctypes import wintypes as w

user32 = ctypes.WinDLL("user32", use_last_error=True)
kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)

ENUMPROC = ctypes.WINFUNCTYPE(w.BOOL, w.HWND, w.LPARAM)
ULONG_PTR = ctypes.c_size_t


def _assinar(dll, nome, retorno, *args):
    f = getattr(dll, nome)
    f.restype, f.argtypes = retorno, args


# Sem isto o ctypes corta ponteiros de 64 bits pela metade.
_assinar(user32, "EnumWindows", w.BOOL, ENUMPROC, w.LPARAM)
_assinar(user32, "IsWindowVisible", w.BOOL, w.HWND)
_assinar(user32, "IsIconic", w.BOOL, w.HWND)
_assinar(user32, "ShowWindow", w.BOOL, w.HWND, ctypes.c_int)
_assinar(user32, "GetWindowTextW", ctypes.c_int, w.HWND, w.LPWSTR, ctypes.c_int)
_assinar(user32, "GetWindowThreadProcessId", w.DWORD, w.HWND, ctypes.POINTER(w.DWORD))
_assinar(user32, "GetForegroundWindow", w.HWND)
_assinar(user32, "SetForegroundWindow", w.BOOL, w.HWND)
_assinar(user32, "GetAncestor", w.HWND, w.HWND, w.UINT)
_assinar(user32, "GetWindowLongW", w.LONG, w.HWND, ctypes.c_int)
_assinar(user32, "SetWindowLongW", w.LONG, w.HWND, ctypes.c_int, w.LONG)
_assinar(user32, "RegisterHotKey", w.BOOL, w.HWND, ctypes.c_int, w.UINT, w.UINT)
_assinar(user32, "GetMessageW", ctypes.c_int, ctypes.POINTER(w.MSG), w.HWND, w.UINT, w.UINT)
_assinar(user32, "CreateWindowExW", w.HWND, w.DWORD, w.LPCWSTR, w.LPCWSTR, w.DWORD,
         ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int,
         w.HWND, w.HMENU, w.HINSTANCE, w.LPVOID)
_assinar(user32, "OpenClipboard", w.BOOL, w.HWND)
_assinar(user32, "EmptyClipboard", w.BOOL)
_assinar(user32, "CloseClipboard", w.BOOL)
_assinar(user32, "SetClipboardData", w.HANDLE, w.UINT, w.HANDLE)
_assinar(user32, "MessageBoxW", ctypes.c_int, w.HWND, w.LPCWSTR, w.LPCWSTR, w.UINT)
_assinar(kernel32, "GlobalAlloc", w.HGLOBAL, w.UINT, ctypes.c_size_t)
_assinar(kernel32, "GlobalLock", w.LPVOID, w.HGLOBAL)
_assinar(kernel32, "GlobalUnlock", w.BOOL, w.HGLOBAL)
_assinar(kernel32, "OpenProcess", w.HANDLE, w.DWORD, w.BOOL, w.DWORD)
_assinar(kernel32, "CloseHandle", w.BOOL, w.HANDLE)
_assinar(kernel32, "QueryFullProcessImageNameW", w.BOOL, w.HANDLE, w.DWORD,
         w.LPWSTR, ctypes.POINTER(w.DWORD))
_assinar(kernel32, "CreateMutexW", w.HANDLE, w.LPVOID, w.BOOL, w.LPCWSTR)


class MOUSEINPUT(ctypes.Structure):
    _fields_ = [("dx", w.LONG), ("dy", w.LONG), ("mouseData", w.DWORD),
                ("dwFlags", w.DWORD), ("time", w.DWORD), ("dwExtraInfo", ULONG_PTR)]


class KEYBDINPUT(ctypes.Structure):
    _fields_ = [("wVk", w.WORD), ("wScan", w.WORD), ("dwFlags", w.DWORD),
                ("time", w.DWORD), ("dwExtraInfo", ULONG_PTR)]


class _U(ctypes.Union):
    _fields_ = [("mi", MOUSEINPUT), ("ki", KEYBDINPUT)]


class INPUT(ctypes.Structure):
    _fields_ = [("type", w.DWORD), ("u", _U)]


_assinar(user32, "SendInput", w.UINT, w.UINT, ctypes.POINTER(INPUT), ctypes.c_int)


def _enviar(*entradas):
    vetor = (INPUT * len(entradas))(*entradas)
    return user32.SendInput(len(vetor), vetor, ctypes.sizeof(INPUT)) == len(vetor)


def _tecla(vk, soltar=False):
    return INPUT(type=1, u=_U(ki=KEYBDINPUT(wVk=vk, dwFlags=2 if soltar else 0)))


# ---------- WhatsApp ----------

TITULO = re.compile(r"^(\(\d+\+?\)\s*)?WhatsApp( Business| Beta)?( [-–—] .*)?$")
# O aplicativo antigo aparece como "applicationframehost"; os outros são o WhatsApp Web.
ANFITRIOES = {"applicationframehost.exe", "chrome.exe", "msedge.exe", "firefox.exe",
              "brave.exe", "opera.exe"}


def nota_da_janela(exe, titulo):
    """0 = não é o WhatsApp; quanto maior, melhor candidata."""
    exe = exe.lower()
    if exe.startswith("whatsapp") and titulo:
        return 3 if TITULO.match(titulo) else 1
    return 2 if exe in ANFITRIOES and TITULO.match(titulo) else 0


def _executavel(hwnd):
    pid = w.DWORD()
    user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    processo = kernel32.OpenProcess(0x1000, False, pid.value)
    if not processo:
        return ""
    try:
        nome, tamanho = ctypes.create_unicode_buffer(1024), w.DWORD(1024)
        ok = kernel32.QueryFullProcessImageNameW(processo, 0, nome, ctypes.byref(tamanho))
        return os.path.basename(nome.value) if ok else ""
    finally:
        kernel32.CloseHandle(processo)


def achar_whatsapp():
    achadas = []

    def ver(hwnd, _):
        if user32.IsWindowVisible(hwnd):
            titulo = ctypes.create_unicode_buffer(512)
            user32.GetWindowTextW(hwnd, titulo, 512)
            if titulo.value:
                nota = nota_da_janela(_executavel(hwnd), titulo.value)
                if nota:
                    achadas.append((nota, hwnd))
        return True

    user32.EnumWindows(ENUMPROC(ver), 0)
    # max() fica com a primeira em caso de empate, que é a janela mais à frente.
    return max(achadas, key=lambda a: a[0])[1] if achadas else None


def trazer_para_frente(hwnd):
    if user32.IsIconic(hwnd):
        user32.ShowWindow(hwnd, 9)
    # O Windows só deixa trocar a janela ativa quem gerou a última entrada;
    # um movimento de mouse de zero pixels cumpre a exigência sem efeito nenhum.
    _enviar(INPUT(type=0, u=_U(mi=MOUSEINPUT(dwFlags=1))))
    user32.SetForegroundWindow(hwnd)
    for _ in range(20):
        if user32.GetForegroundWindow() == hwnd:
            return True
        time.sleep(0.05)
    return False


def copiar(texto):
    dados = (texto.replace("\r\n", "\n").replace("\n", "\r\n") + "\0").encode("utf-16-le")
    for _ in range(20):  # outro programa pode estar segurando a área de transferência
        if user32.OpenClipboard(None):
            break
        time.sleep(0.05)
    else:
        raise OSError("área de transferência ocupada")
    try:
        user32.EmptyClipboard()
        bloco = kernel32.GlobalAlloc(0x0002, len(dados))
        ctypes.memmove(kernel32.GlobalLock(bloco), dados, len(dados))
        kernel32.GlobalUnlock(bloco)
        if not user32.SetClipboardData(13, bloco):
            raise ctypes.WinError(ctypes.get_last_error())
    finally:
        user32.CloseClipboard()


def colar_no_whatsapp(texto):
    """Põe o texto na caixa de mensagem. Nunca aperta Enter: quem envia é a pessoa.

    Devolve "colado", "sem_whatsapp" ou "sem_foco"; em todos os casos o texto
    fica na área de transferência.
    """
    copiar(texto)
    hwnd = achar_whatsapp()
    if not hwnd:
        return "sem_whatsapp"
    ja_estava = user32.GetForegroundWindow() == hwnd
    if not ja_estava and not trazer_para_frente(hwnd):
        return "sem_foco"
    if not ja_estava:
        time.sleep(0.3)  # o WhatsApp devolve o cursor à caixa de mensagem
    ctrl, v = 0x11, 0x56
    ok = _enviar(_tecla(ctrl), _tecla(v), _tecla(v, True), _tecla(ctrl, True))
    return "colado" if ok else "sem_foco"


# ---------- utilidades ----------

def ouvir_tecla(nome, ao_apertar, ao_falhar):
    """Avisa quando a tecla (F1 a F24) é apertada, em qualquer programa."""
    achado = re.fullmatch(r"F([1-9]|1\d|2[0-4])", nome.strip().upper())
    if not achado:
        return ao_falhar(f'"{nome}" não serve como tecla: use de F1 a F24.')
    vk = 0x70 + int(achado.group(1)) - 1

    def ciclo():
        # Janela invisível, só para receber o aviso da tecla (-3 = sem tela).
        dona = user32.CreateWindowExW(0, "STATIC", None, 0, 0, 0, 0, 0, w.HWND(-3),
                                      None, None, None)
        if not user32.RegisterHotKey(dona, 1, 0x4000, vk):
            return ao_falhar(f"Outro programa já usa a tecla {nome}. "
                             'Troque a "tecla" no config.json.')
        msg = w.MSG()
        while user32.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
            if msg.message == 0x0312:
                ao_apertar()

    threading.Thread(target=ciclo, daemon=True).start()


def nao_roubar_foco(id_tk):
    """Clicar na janelinha não tira o cursor do WhatsApp."""
    hwnd = user32.GetAncestor(id_tk, 2)
    estilo = user32.GetWindowLongW(hwnd, -20)
    user32.SetWindowLongW(hwnd, -20, estilo | 0x08000000 | 0x00000080)


def primeira_copia():
    kernel32.CreateMutexW(None, False, "DitadoWhatsApp")
    return ctypes.get_last_error() != 183


def avisar(mensagem):
    user32.MessageBoxW(None, mensagem, "Ditado WhatsApp", 0x40)
