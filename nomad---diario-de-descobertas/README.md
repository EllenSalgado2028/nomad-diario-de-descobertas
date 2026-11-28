# NOMAD — Diário de descobertas

## 1. Apresentação

O NOMAD — Diário de descobertas é um aplicativo mobile desenvolvido com React Native e Expo. Seu objetivo é permitir que o usuário registre lugares visitados, armazene lembranças e consulte seu histórico de descobertas.

O aplicativo utiliza a geolocalização do dispositivo para obter as coordenadas dos locais registrados.

## 2. Tecnologias utilizadas

- React Native
- Expo SDK 58
- JavaScript
- React Navigation
- Expo Location
- AsyncStorage
- Expo Vector Icons

## 3. Funcionalidades

- Registrar lugares visitados.
- Adicionar título e descrição aos registros.
- Capturar a localização atual por GPS.
- Armazenar registros localmente.
- Consultar o histórico de visitas.
- Pesquisar lugares e cidades.
- Visualizar os detalhes de cada registro.
- Excluir registros.
- Abrir a localização no Google Maps.
- Consultar estatísticas das descobertas.

## 4. Recurso nativo utilizado

O aplicativo utiliza o recurso de geolocalização por meio da biblioteca Expo Location. A permissão de localização é solicitada ao usuário durante a utilização da funcionalidade.

Caso a permissão seja negada, o aplicativo continua funcionando, permitindo o acesso às demais funcionalidades.

## 5. Armazenamento de dados

Os registros são armazenados localmente no dispositivo utilizando AsyncStorage.

## 6. Acesso ao projeto

**Expo Snack:**

https://snack.expo.dev/@ellensalgado/nomad---diario-de-descobertas

**Repositório GitHub:** será disponibilizado após a publicação do projeto.

## 7. Testes realizados

O aplicativo foi executado e testado em dispositivo móvel. Foram verificadas a navegação entre telas, criação e consulta de registros, utilização da localização, comportamento com permissão de GPS negada e exclusão de registros.