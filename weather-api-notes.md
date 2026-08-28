# Integração meteorológica

A integração utilizará a API pública do [Open-Meteo](https://open-meteo.com/en/docs), consultada diretamente no frontend porque não exige chave de API para este uso. Serão feitas duas consultas separadas ao endpoint de previsão, uma para Santiago (`-33.4489,-70.6693`) e outra para Valle Nevado (`-33.3528,-70.2486`), solicitando `current=temperature_2m,weather_code` e `temperature_unit=celsius`.

O código de condição seguirá os códigos WMO documentados pela própria API, convertidos para descrições e ícones simples no frontend. Os dados serão mantidos em `localStorage` por localização e atualizados a cada 15 minutos. Em caso de erro, será mostrada a última leitura válida com indicação temporal; sem cache, o cartão permanecerá em estado “a obter dados”.
