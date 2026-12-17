![GitHub release](https://img.shields.io/github/v/release/realsigmamusic/openarranger?include_prereleases)
![License](https://img.shields.io/github/license/realsigmamusic/openarranger)
![JavaScript](https://img.shields.io/github/languages/top/realsigmamusic/openarranger)

# OpenArranger

Ferramenta de acompanhamento musical open-source, web-based e offline-first para performances ao vivo — agora com **pedal MIDI** para comandar com o pé (Bluetooth ou USB), **kit e style de fábrica** prontos para tocar, além de botão Cancel, controle pelo teclado do computador e gravação e exportação MIDI.

## Sumário

- [Visão Geral](#visão-geral)
- [Principais Recursos](#principais-recursos)
- [Gravação e Exportação MIDI](#gravação-e-exportação-midi)
- [ReSync](#resync)
- [Cancel](#cancel)
- [Controle pelo Teclado](#controle-pelo-teclado)
- [Pedal MIDI](#pedal-midi)
- [Kit de Som (`.kit`)](#kit-de-som-kit)
- [Kit de Fábrica](#kit-de-fábrica)
- [Estilo (`.style`)](#estilo-style)
- [Link de Kits por Style](#link-de-kits-por-style)
- [Boas Práticas para Criação de Estilos](#boas-práticas-para-criação-de-estilos)
- [Licença e Créditos](#licença-e-créditos)

## Visão Geral

O OpenArranger emula teclados arranjadores físicos no navegador, com **zero latência de áudio** e funcionamento **100% offline** (PWA). Projetado para músicos solo que tocam ao vivo, permite o controle em tempo real de padrões de bateria não-lineares (Mains, Fills, Intros, Endings, Breaks) — e agora também **grava e exporta sua performance como MIDI quantizado**.

[![Screenshot](screenshot.gif)](screenshot.gif)

## Principais Recursos

- **Interface focada em performance:** grade vertical ampla e ergonômica, otimizada para dispositivos móveis em ambiente de palco
- **Quantização dinâmica:** transições no grid (compassos inteiros, metade ou ¼)
- **ReSync:** quebra o compasso na metade ao vivo com um toque (4/4 vira 2/4), sem parar a música e sem mexer no BPM
- **Cancel:** desfaz uma transição enfileirada por engano — e se a virada já entrou atrasada, sai dela no próximo tempo e volta para a Main sem perder a sincronia
- **Variação + / −:** navega entre as variações A → B → C → D (circular) com dois botões, executando a virada (Fill In) da variação de destino; parado, apenas seleciona a Main
- **Motor de ritmo duplo:** canais independentes para Ritmo Principal e Sub-Ritmo, cada um com seleção de kit e controle de volume
- **Motor de áudio com zero latência:** Web Audio API sincronizado
- **Feedback visual e tátil:** botões antecipam a seção de destino; vibração confirma comandos (Android)
- **Gravação ao vivo em MIDI:** registre toda a sua performance e exporte como arquivo `.mid` quantizado, com BPM e fórmula de compasso preservados (inclusive compassos curtos do ReSync)
- **Reprodutor interno:** ouça a última gravação instantaneamente sem sair do app
- **Controle pelo teclado:** comande tudo pelo teclado do notebook, com modo **Learn** para associar qualquer tecla a qualquer função — as associações ficam salvas no aparelho, sem login
- **Pedal MIDI:** comande com o pé, por pedal Bluetooth ou USB (ex.: M-VAVE Chocolate), associando cada switch a uma função pisando nele — sem precisar saber o que é CC ou Program Change
- **Biblioteca:** gerencie e exclua os styles e kits salvos no aparelho
- **Kit e style de fábrica:** o app já abre com kit de bateria (duas caixas para escolher) e um style de demonstração na biblioteca, prontos para tocar — e excluíveis como qualquer outro item
- **Créditos e informações:** o botão **i** mostra os créditos do projeto, os dados do style carregado e um botão **Atualizar o app** para buscar a versão nova sem fechar e reabrir
- **Link de kits por style:** cada style pode declarar os kits dos dois canais; trocar de style troca os kits junto, sem lembrar de acertar os seletores
- **Padrões abertos:** arquivos MIDI, SFZ e JSON legíveis e editáveis
- **Arquitetura desacoplada:** kits e estilos são intercambiáveis

## Gravação e Exportação MIDI

O OpenArranger inclui um **gravador de performance integrado**, acessível por dois botões no cabeçalho:

- **Gravar:** arma a gravação, que começa no próximo início de compasso (ou junto com o Start, se a música estiver parada). Com a gravação em andamento, tocar no botão encerra e exporta o arquivo `.mid` sem interromper a música.
- **Tocar gravação:** reproduz a última gravação com os kits carregados, sem sair do app.

O arquivo exportado é um MIDI Format 1 com:

- **Conductor:** mudanças de BPM e fórmula de compasso (inclusive os compassos curtos criados pelo [ReSync](#resync)).
- **Rhythm** e **SubRhythm:** uma track para cada canal, com as notas quantizadas no grid.

Mudanças de BPM feitas durante a gravação respeitam a quantização escolhida, para que o tempo gravado caia no grid junto com as notas.

## ReSync

Botão grande (embaixo, entre o Break e o Start) que corrige o compasso ao vivo, sem parar a música e sem mexer no BPM — útil quando a cantora entra errada ou a música quebra o compasso (ex.: um 2/4 no meio de um 4/4).

- O corte é sempre na **metade do compasso**, arredondada para cima até o próximo pulso: em 4/4 o compasso vira 2/4, em 3/4 vira 2/4, em 6/8 vira 3/8, em 12/8 vira 6/8. A janela para acertar tocando é bem maior, e não existe compasso de 1/4 ou 3/4 acidental para consertar no meio da música.
- Apertar **depois da metade** não corta nada: o botão avisa na barra de status e o compasso segue inteiro.
- BPM e seção não mudam. Se houver Fill, Break ou Ending enfileirado, ele entra no novo "1".
- Em seções com vários compassos, o compasso cortado conta como concluído e a música segue para o próximo; cortando o último, vale o fim normal da seção.
- Em compassos compostos, o pulso é o definido por `beatUnit` (ex.: `"4."` em 6/8 gera 2 pulsos). Sem `beatUnit`, vale a semínima.
- Na gravação MIDI, o compasso curto aparece de verdade: o arquivo registra a nova fórmula no início dele e a volta à fórmula original no compasso seguinte. Cada corte gera seu par de trocas; se dois cortes seguidos caem no mesmo instante, vale a última fórmula.

**Observações**

- O corte considera o tempo que você *ouve* (com a latência de saída do áudio descontada), não o que o app já agendou.
- Notas já agendadas no áudio não podem ser recolhidas: se você apertar nos últimos ~100 ms antes da metade, o corte pode não acontecer e a barra de status avisa.
- O ReSync só funciona com a música tocando.

## Cancel

Botão ao lado do Break, na fileira de performance: o botão de "arrependi" do palco. Com quantização de meio compasso ou compasso inteiro, um clique atrasado faz a virada entrar no compasso errado — o Cancel existe para esse momento.

- **Transição enfileirada ainda não entrou** (Fill, Intro, Ending, Break ou repetição da seção): o Cancel desfaz a fila e a música continua na seção atual.
- **A virada já entrou atrasada:** apertar Cancel sai dela no **próximo tempo** e entra na Main de destino no tempo correspondente, sem perder a sincronia com o BPM. Apertou no tempo 2 da virada, os tempos 3 e 4 já são Main. Vale também para Break, Intro e Ending — inclusive resgatar um Ending apertado por engano antes de a música parar.
- Se a virada tinha variação de destino (ex.: Fill In AB indo para a Main B), o Cancel volta para a **Main B**: musicalmente a página já virou.
- Sem nada para cancelar, o botão avisa e não faz nada. Apertar duas vezes não desfaz o cancelamento.
- No teclado, a tecla padrão é **`N`** (ao lado do `B` do Break), remapeável no modo Learn como qualquer outro comando. Quem já tinha associações salvas recebe a tecla automaticamente, sem perder o mapa próprio.
- O Cancel só funciona com a música tocando.

## Controle pelo Teclado

Quem toca com um notebook ao lado pode comandar o OpenArranger pelo **teclado do computador**, sem tocar na tela. Apertar uma tecla faz exatamente o mesmo que tocar no botão correspondente — mesma quantização, mesmo comportamento. Apertar a tecla da Main atual, por exemplo, reinicia a seção do compasso 1, igual a clicar nela.

### Mapa padrão

O app já vem com um mapa pensado para a ergonomia de um teclado de notebook: mão esquerda nas fileiras de seções, mão direita nas setas e pontuações.

| Tecla | Função |
|-------|--------|
| `Espaço` | Start / Stop |
| `Q` `W` `E` | Ending A / B / C |
| `A` `S` `D` | Intro A / B / C |
| `Z` `X` `C` `V` | Fill In A / B / C / D |
| `B` | Break |
| `N` | Cancel |
| `←` / `→` | Variação − / + |
| `↑` / `↓` | BPM + / − |
| `;` | Tap Tempo |
| `/` | ReSync |

### Modo Learn

No botão **Teclas**, cada função mostra sua tecla atual e um botão **Learn**: clique nele, pressione a tecla desejada e ela passa a comandar aquela função. Assim, cada músico escolhe quais funções quer controlar pelo teclado e com quais teclas.

- As associações ficam **salvas no aparelho** (IndexedDB), sem login e sem enviar dado nenhum.
- Se a tecla já pertencer a outra função, o app avisa e só troca se você pressionar a mesma tecla de novo — nada é substituído em silêncio. `Esc` cancela o aprendizado.
- Dá para limpar a tecla de uma função, limpar todas ou restaurar o mapa padrão.
- As teclas `;` e `/` funcionam tanto em teclado **ABNT2** quanto americano.
- Enquanto você digita no campo de BPM, as teclas não comandam o app. Depois de usar um seletor (ritmo, kit, quantização), o foco volta para a página e o teclado responde na hora. Segurar uma tecla não dispara a função repetida (exceto BPM +/−, onde repetir é útil).

## Pedal MIDI

Quem toca violão ou guitarra com as duas mãos ocupadas pode comandar o OpenArranger com um **pedal MIDI** de chão — Bluetooth ou USB (desenvolvido com o M-VAVE Chocolate). Pisar no switch faz exatamente o mesmo que tocar no botão da tela, com a mesma quantização, e o botão pisca para confirmar.

### Conectando

- **Bluetooth (celular):** ligue o pedal e, no OpenArranger, abra **Controles** e toque em **Conectar pedal Bluetooth**. O navegador mostra a lista de pedais por perto (o Chocolate aparece como **FootCtrl**); escolha o seu. Não precisa parear antes nas configurações do celular — e feche o aplicativo do pedal, se ele estiver conectado, porque o pedal só conversa com um aparelho por vez.
- **USB (computador ou celular com cabo/OTG):** plugue o pedal, abra **Controles** e toque em **Conectar pedal USB**. O navegador pede a permissão MIDI uma única vez; depois disso, o app conecta sozinho ao abrir.

O nome do aparelho conectado aparece ao lado dos botões.

> O suporte a MIDI em páginas web existe no Chrome (Android e computador). No Chrome do Android, o caminho MIDI comum só enxerga aparelho plugado no USB — por isso o Bluetooth usa o botão próprio. No iPhone, o Safari não oferece nenhum dos dois recursos.

### Associando os switches (Learn)

Na tela de Controles, cada função tem, além da tecla, uma coluna **Pedal**: toque em **Pedal** na função desejada e **pise no switch** que vai comandá-la. Pronto — não é preciso configurar o pedal nem saber que mensagem ele manda: o app entende Program Change, Control Change e Note On, e guarda a associação no aparelho, sem login.

- Se o switch já comandar outra função, o app avisa e só troca se você pisar de novo — nada é roubado em silêncio.
- Soltar o switch não dispara nada; segurar não repete (exceto BPM +/−).
- O × ao lado limpa a associação da função. Restaurar os padrões das teclas não mexe no pedal.
- Com 4 switches, um mapa inicial que funciona bem ao vivo: **Variação −, Variação +, Fill, ReSync**. O comando **Fill** é genérico: solta a virada da variação atual e volta para a mesma Main (no Main B, toca o Fill In BB e retorna ao Main B) — um switch só para virada, sem gastar quatro com Fill In A/B/C/D. Ele não tem tecla padrão porque na tela e no teclado basta tocar o Fill In da letra atual; o comando existe para o pedal.

## Kit de Som (.kit)

Um Kit de Som é um arquivo `.zip` renomeado para `.kit`.

Sua estrutura deve conter um ou mais arquivos `.sfz` na raiz e uma única pasta `Samples/` contendo todos os arquivos de áudio utilizados (WAV ou FLAC).

```
Sounds.kit
├── DrumKit.sfz
├── PercussionKit.sfz
└── Samples/
    ├── 36 Kick.wav
    ├── 37 Side Stick.wav
    └── ...
```

Quando um kit possui vários arquivos SFZ, o OpenArranger disponibiliza um seletor independente para cada canal:

- **Rhythm** (bateria principal)
- **Sub Rhythm** (percussão)

Isso permite combinar diferentes kits durante a execução.

### Opcodes SFZ suportados

#### `<control>`

- `default_path`

#### `<global>`, `<master>`, `<group>` e `<region>`

- `volume` (dB) e `tune` (cents) — somam entre os níveis
- `loop_mode` (`one_shot`, `loop_continuous`, `loop_sustain`), `loop_start` e `loop_end`

#### `<group>` e `<region>`

- `group`
- `off_by` (choke: tocar uma região silencia as do grupo indicado, ex.: hi-hat aberto/fechado)

#### `<region>`

- `key`
- `sample`

### Exemplo

```sfz
<control> default_path=Samples/

<global> loop_mode=one_shot

<region> key=36 sample=36 Kick.wav
<region> key=37 sample=37 Side Stick.wav
<region> key=38 sample=38 Snare.wav
<region> key=39 sample=39 Hand Clap.wav
<region> key=40 sample=40 Snare Tight.wav
<region> key=41 sample=41 Floor Tom L.wav
<region> key=42 sample=42 Hi-Hat Closed.wav group=1 off_by=1
<region> key=43 sample=43 Floor Tom H.wav
<region> key=44 sample=44 Hi-Hat Pedal.wav group=1 off_by=1
<region> key=45 sample=45 Low Tom.wav
<region> key=46 sample=46 Hi-Hat Open.wav group=1 off_by=1
```

---

## Kit de Fábrica

O OpenArranger já vem com um kit de bateria e um style de demonstração **8Beat**: na primeira abertura, eles são semeados na biblioteca do aparelho (uma única vez, inclusive para quem já usava o app) e podem ser excluídos como qualquer kit ou style importado — excluídos, não voltam.

O kit de fábrica traz dois SFZ que dividem as mesmas amostras e diferem só na caixa:

- **NakedDrumKit1** — caixa Ayotte 14"×5" silver sparkle
- **NakedDrumKit2** — caixa Pearl 13"×6,5" Joey Jordison

As amostras são do [Naked Drums](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums), de Wilkinson Audio (SFZ por kinwie), sob licença CC BY 4.0 — ver [Licença e Créditos](#licença-e-créditos). Para o kit de fábrica, foi selecionada uma amostra por nota, com remap para o padrão General MIDI, equalização e volumes calibrados diretamente nas amostras e conversão para FLAC.

---

## Estilo (.style)

Um Estilo é um arquivo `.zip` renomeado para `.style`.

Ele deve conter exatamente:

- um arquivo `.mid`;
- um arquivo `.json`;

ambos na raiz do arquivo.

```
MyStyle.style
├── style.mid
└── style.json
```

Os nomes dos arquivos não importam; o OpenArranger identifica cada arquivo apenas pela extensão.

É possível carregar vários estilos simultaneamente e alternar entre eles através da interface.

Sempre que um novo estilo é selecionado, sua execução começa na **Intro A**.

---

## Arquivo MIDI

O arquivo MIDI deve ser do **Tipo 0**.

Pode conter um ou mais canais. Normalmente utiliza-se:

- Canal 10 para bateria;
- Canal 9 para percussão.

Entretanto, qualquer canal pode ser utilizado desde que seja informado corretamente no `style.json`.

### Informações ignoradas

O OpenArranger **não utiliza** informações presentes no arquivo MIDI como:

- BPM;
- Time Signature;
- Markers;
- Program Change;
- Control Change.

Essas informações devem ser definidas no arquivo `style.json`.

---

## style.json

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `name` | string | ✓ | Nome do estilo |
| `timeSignature` | array | ✓ | Ex.: `[4,4]`, `[6,8]` |
| `bpm` | number | ✓ | Andamento inicial |
| `Rhythm` | number | ✓ | Canal MIDI da bateria (1–16) |
| `subRhythm` | number | | Canal MIDI da percussão (1–16); omita se o style não tiver canal de percussão |
| `sections` | object | ✓ | Mapeamento das seções |
| `beatUnit` | string ou number | | Unidade da pulsação em compassos compostos |
| `RhythmKit` | string | | Nome do SFZ do kit do canal Rhythm (ver [Link de Kits por Style](#link-de-kits-por-style)) |
| `subRhythmKit` | string | | Nome do SFZ do kit do canal SubRhythm |

### Exemplo

```json
{
  "name": "16BeatBallad",
  "timeSignature": [4, 4],
  "bpm": 60,
  "Rhythm": 10,
  "subRhythm": 9,
  "sections": {
    "Main A": { "startBar": 2, "endBar": 6 },
    "Main B": { "startBar": 6, "endBar": 10 },
    "Main C": { "startBar": 10, "endBar": 14 },
    "Main D": { "startBar": 14, "endBar": 18 },
    "Fill In A": { "startBar": 18, "endBar": 19 },
    "Fill In B": { "startBar": 19, "endBar": 20 },
    "Fill In C": { "startBar": 20, "endBar": 21 },
    "Fill In D": { "startBar": 21, "endBar": 22 },
    "Intro A": { "startBar": 22, "endBar": 23 },
    "Intro B": { "startBar": 23, "endBar": 25 },
    "Intro C": { "startBar": 25, "endBar": 29 },
    "Ending A": { "startBar": 29, "endBar": 31 },
    "Ending B": { "startBar": 31, "endBar": 33 },
    "Ending C": { "startBar": 33, "endBar": 36 },
    "Break": { "startBar": 36, "endBar": 37 }
  }
}
```

### Viradas e Breaks contextualizados (opcional)

Além das viradas padrão (`Fill In A` a `Fill In D`) e do `Break` único, o `style.json` aceita opcionalmente:

- **Até 16 viradas contextuais (`Fill In AA` até `Fill In DD`):** executadas conforme a variação de origem e a variação de destino (ex.: `Fill In AB` ao sair de `Main A` para `Main B`).
- **Até 4 Breaks contextuais (`Break A` até `Break D`):** um Break específico para cada variação ativa.

O criador pode definir apenas as transições desejadas diretamente em `sections` (ou nos blocos opcionais `transitions` e `breaks`). Quando uma combinação específica não existe no estilo, o OpenArranger aplica fallback automático para a virada da variação de destino/origem ou para o formato legado (`Fill In A`–`D` e `Break`).

---

### beatUnit

Em compassos compostos (`6/8`, `9/8`, `12/8` etc.), o campo `beatUnit` define qual é a unidade da pulsação.

| Valor  | Significado       |
|--------|-------------------|
| `4`    | Semínima (padrão) |
| `8`    | Colcheia          |
| `"4."` | Semínima pontuada |
| `2`    | Mínima            |

Exemplo:

```json
{
  "name": "Ballad",
  "timeSignature": [6, 8],
  "beatUnit": "4.",
  "bpm": 72
}
```

Quando omitido, o OpenArranger assume `4`.

O `beatUnit` também define o pulso usado pelo [ReSync](#resync): em `6/8` com `"4."`, o compasso tem 2 pulsos e o corte gera um compasso de 3/8.

---

## Link de Kits por Style

Um style pode declarar quais kits ele quer nos dois canais, pelos campos opcionais `RhythmKit` e `subRhythmKit` do `style.json`, com o nome do arquivo SFZ:

```json
{
  "name": "MeuRitmo",
  "Rhythm": 10,
  "subRhythm": 9,
  "RhythmKit": "NakedDrumKit1.sfz",
  "subRhythmKit": "NakedDrumKit1.sfz"
}
```

Ao selecionar o style, o OpenArranger procura esses SFZ entre os kits carregados e acerta os dois seletores sozinho — trocar de style troca os kits junto, sem precisar lembrar qual kit combina com cada ritmo.

- A busca é pelo nome do SFZ, com ou sem a extensão `.sfz`, sem diferenciar maiúsculas. Se dois pacotes tiverem um SFZ de mesmo nome, dá para qualificar com o nome do pacote: `"MeuPacote/NakedDrumKit1.sfz"`.
- Se o kit declarado não estiver carregado, o canal mantém o kit atual e a barra de status avisa. Importando o kit depois, ele já entra no canal certo do style ativo.
- Trocar o kit manualmente continua valendo até a próxima troca de style.
- Styles antigos, sem esses campos, funcionam como sempre: nenhum kit é mexido.

### Criando o link no REAPER

Com o script `exportStyleJSON.lua`, o link nasce do **nome da pista**: nomeie a pista de cada canal com o nome do kit que você está ouvindo (ex.: `NakedDrumKit1`, com ou sem a extensão `.sfz`) e o exportador escreve `RhythmKit`/`subRhythmKit` no JSON. Pista sem nome não cria link nenhum.

---

## Boas práticas para criação de estilos

- Utilize **Markers** na DAW para facilitar futuras edições, mesmo que o OpenArranger os ignore.
- Recomenda-se que **Fills** e **Breaks** tenham apenas um compasso.
- **Intros** e **Endings** podem ter qualquer duração.
- As seções **Main** funcionam melhor com dois ou mais compassos, embora um compasso também seja permitido.
- Para um resultado mais natural, coloque o prato de ataque no último instante do compasso anterior, com duração mínima, criando a sensação de que ele ocorre no início do compasso seguinte.

---

## Licença e Créditos

Este projeto é distribuído sob a Licença MIT.

Veja o arquivo **LICENSE**.

### Créditos

- Utilitário de ícones maskable por NotWoods
- JSZip
- Amostras do kit de fábrica: [Naked Drums](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums), de Wilkinson Audio, SFZ por kinwie, sob licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Alterações feitas: seleção de uma amostra por nota, remap para General MIDI, equalização e volumes calibrados nas amostras e conversão para FLAC.
- Amostras de percussão do kit de fábrica (sticks, sidestick, bongôs e congas): [VCSL](https://github.com/sgossner/VCSL), de Versilian Studios, e [FreePats World Percussion](https://github.com/freepats/world-percussion), em domínio público (CC0). Alterações feitas: seleção de uma amostra por nota, remap para General MIDI, volumes calibrados e conversão para FLAC.