![GitHub release](https://img.shields.io/github/v/release/realsigmamusic/openarranger?include_prereleases)
![License](https://img.shields.io/github/license/realsigmamusic/openarranger)
![JavaScript](https://img.shields.io/github/languages/top/realsigmamusic/openarranger)

# OpenArranger

**Seu baterista de bolso.** Acompanhamento de bateria e percussão ao vivo para quem toca sozinho — violão e voz, guitarra, acompanhando um cantor — com viradas, variações, intros, endings e breaks comandados em tempo real pela tela, pelo teclado do notebook ou por **pedal MIDI** (Bluetooth ou USB). Open-source, roda no navegador, funciona **100% offline** (PWA), sem login, sem conta e sem enviar dado nenhum. Já abre com **kit e dois styles de fábrica** prontos para tocar.

<a id="sumario"></a>

## Sumário

- [Visão Geral](#visao-geral)
- [Principais Recursos](#principais-recursos)
- [Gravação e Exportação MIDI](#gravacao-e-exportacao-midi)
- [ReSync](#resync)
- [Cancel](#cancel)
- [Controle pelo Teclado](#controle-pelo-teclado)
- [Pedal MIDI](#pedal-midi)
- [O Painel](#o-painel)
- [Soundcheck](#soundcheck)
- [Compatibilidade: o que funciona e o que ainda não](#compatibilidade-o-que-funciona-e-o-que-ainda-nao)
- [Kit de Som (`.kit`)](#kit-de-som-kit)
- [Kit de Fábrica](#kit-de-fabrica)
- [Estilo (`.style`)](#estilo-style)
- [Link de Kits por Style](#link-de-kits-por-style)
- [Boas Práticas para Criação de Styles](#boas-praticas-para-criacao-de-styles)
- [Boas Práticas para Criação de Kits](#boas-praticas-para-criacao-de-kits)
- [Dicas de Palco e Solução de Problemas](#dicas-de-palco-e-solucao-de-problemas)
- [Licença e Créditos](#licenca-e-creditos)

<a id="visao-geral"></a>

## Visão Geral

O OpenArranger emula teclados arranjadores físicos no navegador, com latência de áudio mínima e funcionamento **100% offline** (PWA). Projetado para músicos solo que tocam ao vivo, permite o controle em tempo real de padrões de bateria não-lineares (Mains, Fills, Intros, Endings, Breaks) — e agora também **grava e exporta sua performance como MIDI quantizado**.

[![Screenrecorder](screenrecorder.gif)](screenrecorder.gif)

[↑ Voltar ao sumário](#sumario)

<a id="principais-recursos"></a>

## Principais Recursos

- **Interface focada em performance:** grade vertical ampla e ergonômica, otimizada para dispositivos móveis em ambiente de palco
- **Quantização dinâmica:** transições no grid (compassos inteiros, metade ou ¼)
- **ReSync:** quebra o compasso na metade ao vivo com um toque (4/4 vira 2/4), sem parar a música e sem mexer no BPM
- **Cancel:** desfaz uma transição enfileirada por engano — e se a virada já entrou atrasada, sai dela no próximo tempo e volta para a Main sem perder a sincronia
- **Variação + / −:** navega entre as variações A → B → C → D (circular) com dois botões, executando a virada (Fill In) da variação de destino; parado, apenas seleciona a Main
- **Motor de ritmo duplo:** canais independentes para Ritmo Principal e Sub-Ritmo, cada um com seleção de kit e controle de volume
- **Motor de áudio de baixa latência:** Web Audio API sincronizado
- **Feedback visual e tátil:** botões antecipam a seção de destino; vibração confirma comandos (Android)
- **Gravação ao vivo em MIDI:** registre toda a sua performance e exporte como arquivo `.mid` quantizado, com BPM e fórmula de compasso preservados (inclusive compassos curtos do ReSync)
- **Reprodutor interno:** ouça a última gravação instantaneamente sem sair do app
- **Controle pelo teclado:** comande tudo pelo teclado do notebook, com modo **Learn** para associar qualquer tecla a qualquer função — as associações ficam salvas no aparelho, sem login
- **Pedal MIDI:** comande com o pé, por pedal Bluetooth ou USB (ex.: M-VAVE Chocolate), associando cada switch a uma função pisando nele — sem precisar saber o que é CC ou Program Change
- **Painel LCD:** style e BPM grandes, kits dos dois canais, LEDs do compasso que acompanham a fórmula (2/4, 3/4, 4/4, 6/8, 12/8…) e uma dock discreta de destinos iguais — **Import**, **Soundcheck**, **Learn** e **Library**. Tocar no nome do style abre a lista direto; tocar nos kits abre a escolha dos dois canais
- **Import único:** um botão só importa `.style` e `.kit`, juntos se quiser — o app separa pela extensão, e um style que declara um kit importado junto já encontra o kit
- **Soundcheck:** tela de passagem de som com o kit peça por peça num teclado vertical (velocity pela posição do toque, da esquerda fraca para a direita forte), volumes Rhythm/SubRhythm e o EQ global — tudo antes de tocar, sem tocar variação nenhuma
- **Library:** ouça a última gravação e gerencie e exclua os styles e kits salvos no aparelho
- **Pedal contextual:** o mesmo switch faz uma coisa com a música tocando e outra com ela parada (ex.: tocando Variação +/−, Fill e ReSync; parado, style anterior/próximo, Tap Tempo e Play)
- **Kit e styles de fábrica:** o app já abre com kit de bateria e percussão (duas caixas para escolher) e dois styles de demonstração, um rápido (**8Beat**) e um lento (**16Beat**), prontos para tocar — e excluíveis como qualquer outro item
- **Créditos e informações:** o botão **i** mostra os créditos do projeto, os dados do style carregado e um botão **Atualizar o app** para buscar a versão nova sem fechar e reabrir
- **Link de kits por style:** cada style pode declarar os kits dos dois canais; trocar de style troca os kits junto, sem lembrar de acertar os seletores
- **Padrões abertos:** arquivos MIDI, SFZ e JSON legíveis e editáveis
- **Arquitetura desacoplada:** kits e estilos são intercambiáveis

[↑ Voltar ao sumário](#sumario)

<a id="gravacao-e-exportacao-midi"></a>

## Gravação e Exportação MIDI

O OpenArranger inclui um **gravador de performance integrado**:

- **Gravar:** o botão **REC**, no topo da tela, arma a gravação, que começa no próximo início de compasso (ou junto com o Start, se a música estiver parada). Com a gravação em andamento, tocar no botão encerra e exporta o arquivo `.mid` sem interromper a música.
- **Tocar última gravação:** na **Library**, reproduz a última gravação com os kits carregados, sem sair do app.

O arquivo exportado é um MIDI Format 1 com:

- **Conductor:** mudanças de BPM e fórmula de compasso (inclusive os compassos curtos criados pelo [ReSync](#resync)).
- **Rhythm** e **SubRhythm:** uma track para cada canal, com as notas quantizadas no grid.

Mudanças de BPM feitas durante a gravação respeitam a quantização escolhida, para que o tempo gravado caia no grid junto com as notas.

[↑ Voltar ao sumário](#sumario)

<a id="resync"></a>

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

[↑ Voltar ao sumário](#sumario)

<a id="cancel"></a>

## Cancel

Botão ao lado do Break, na fileira de performance: o botão de "arrependi" do palco. Com quantização de meio compasso ou compasso inteiro, um clique atrasado faz a virada entrar no compasso errado — o Cancel existe para esse momento.

- **Transição enfileirada ainda não entrou** (Fill, Intro, Ending, Break ou repetição da seção): o Cancel desfaz a fila e a música continua na seção atual.
- **A virada já entrou atrasada:** apertar Cancel sai dela no **próximo tempo** e entra na Main de destino no tempo correspondente, sem perder a sincronia com o BPM. Apertou no tempo 2 da virada, os tempos 3 e 4 já são Main. Vale também para Break, Intro e Ending — inclusive resgatar um Ending apertado por engano antes de a música parar.
- Se a virada tinha variação de destino (ex.: Fill In AB indo para a Main B), o Cancel volta para a **Main B**: musicalmente a página já virou.
- Sem nada para cancelar, o botão avisa e não faz nada. Apertar duas vezes não desfaz o cancelamento.
- No teclado, a tecla padrão é **`N`** (ao lado do `B` do Break), remapeável no modo Learn como qualquer outro comando. Quem já tinha associações salvas recebe a tecla automaticamente, sem perder o mapa próprio.
- O Cancel só funciona com a música tocando.

[↑ Voltar ao sumário](#sumario)

<a id="controle-pelo-teclado"></a>

## Controle pelo Teclado

Quem toca com um notebook ao lado pode comandar o OpenArranger pelo **teclado do computador**, sem tocar na tela. Apertar uma tecla faz exatamente o mesmo que tocar no botão correspondente — mesma quantização, mesmo comportamento. Apertar a tecla da Main atual, por exemplo, reinicia a seção do compasso 1, igual a clicar nela.

<a id="mapa-padrao"></a>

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

<a id="modo-learn"></a>

### Modo Learn

No botão **Learn**, cada função mostra sua tecla atual e um botão **Learn**: clique nele, pressione a tecla desejada e ela passa a comandar aquela função. Assim, cada músico escolhe quais funções quer controlar pelo teclado e com quais teclas.

- As associações ficam **salvas no aparelho** (IndexedDB), sem login e sem enviar dado nenhum.
- Se a tecla já pertencer a outra função, o app avisa e só troca se você pressionar a mesma tecla de novo — nada é substituído em silêncio. `Esc` cancela o aprendizado.
- Dá para limpar a tecla de uma função, limpar todas ou restaurar o mapa padrão.
- As teclas `;` e `/` funcionam tanto em teclado **ABNT2** quanto americano.
- Enquanto você digita no campo de BPM, as teclas não comandam o app. Depois de usar um seletor (ritmo, kit, quantização), o foco volta para a página e o teclado responde na hora. Segurar uma tecla não dispara a função repetida (exceto BPM +/−, onde repetir é útil).

[↑ Voltar ao sumário](#sumario)

<a id="pedal-midi"></a>

## Pedal MIDI

Quem toca violão ou guitarra com as duas mãos ocupadas pode comandar o OpenArranger com um **pedal MIDI** de chão — Bluetooth ou USB (desenvolvido com o M-VAVE Chocolate). Pisar no switch faz exatamente o mesmo que tocar no botão da tela, com a mesma quantização, e o botão pisca para confirmar.

<a id="conectando"></a>

### Conectando

- **Bluetooth (celular):** ligue o pedal e, no OpenArranger, abra **Learn** e toque em **Conectar pedal Bluetooth**. O navegador mostra a lista de pedais por perto (o Chocolate aparece como **FootCtrl**); escolha o seu. Não precisa parear antes nas configurações do celular — e feche o aplicativo do pedal, se ele estiver conectado, porque o pedal só conversa com um aparelho por vez.
- **USB (computador ou celular com cabo/OTG):** plugue o pedal, abra **Learn** e toque em **Conectar pedal USB**. O navegador pede a permissão MIDI uma única vez; depois disso, o app conecta sozinho ao abrir.

O nome do aparelho conectado aparece ao lado dos botões.

> O suporte a MIDI em páginas web existe no Chrome (Android e computador). No Chrome do Android, o caminho MIDI comum só enxerga aparelho plugado no USB — por isso o Bluetooth usa o botão próprio. No iPhone, o Safari não oferece nenhum dos dois recursos.

<a id="associando-os-switches-learn"></a>

### Associando os switches (Learn)

Na tela de Learn, cada função tem, além da tecla, uma coluna **Pedal**: toque em **Pedal** na função desejada e **pise no switch** que vai comandá-la. Pronto — não é preciso configurar o pedal nem saber que mensagem ele manda: o app entende Program Change, Control Change e Note On, e guarda a associação no aparelho, sem login.

- Se o switch já comandar outra função, o app avisa e só troca se você pisar de novo — nada é roubado em silêncio.
- Soltar o switch não dispara nada; segurar não repete (exceto BPM +/−).
- O × ao lado limpa a associação da função. Restaurar os padrões das teclas não mexe no pedal.
- Com 4 switches, um mapa inicial que funciona bem ao vivo: **Variação −, Variação +, Fill, ReSync**. O comando **Fill** é genérico: solta a virada da variação atual e volta para a mesma Main (no Main B, toca o Fill In BB e retorna ao Main B) — um switch só para virada, sem gastar quatro com Fill In A/B/C/D. Ele não tem tecla padrão porque na tela e no teclado basta tocar o Fill In da letra atual; o comando existe para o pedal.

<a id="pedal-contextual-tocando-e-parado"></a>

### Pedal contextual: Tocando e Parado

Cada função tem **duas áreas de Learn para o pedal**: **Tocando** e **Parado**. O mesmo switch pode comandar uma função com a música tocando e outra com ela parada — o app decide pelo estado no instante em que você pisa, sem banco, sem combinação de switches e sem atraso de espera.

Com um pedal de 4 switches, um mapa que funciona bem ao vivo:

| Switch | Tocando | Parado |
|--------|---------|--------|
| 1 | Variação − | Style anterior |
| 2 | Variação + | Próximo style |
| 3 | Fill (variação atual) | Tap Tempo |
| 4 | ReSync | Play |

É só um exemplo: quem não usa ReSync pode mapear Break ou qualquer outra função no lugar. **Play/Stop é um comando só**, mapeável em qualquer uma das áreas (ou nas duas). Conflito só existe dentro da mesma área — o mesmo switch em Fill (Tocando) e Tap Tempo (Parado) não é conflito. Quem já tinha switches associados antes não perde nada: a associação antiga vale para as duas áreas, e você refina depois se quiser.

[↑ Voltar ao sumário](#sumario)

<a id="o-painel"></a>

## O Painel

A tela de performance é um painel de aparelho, não uma página: em cima, o **LCD** mostra o que importa tocando — nome do style e BPM grandes, os kits dos canais Rhythm e SubRhythm embaixo, os **LEDs do compasso** acendendo um por tempo (acompanham qualquer fórmula: 2/4, 3/4, 4/4, 6/8, 12/8…) com o número do tempo ao lado, a quantização (**Quant**) e o botão **i** de créditos e informações sempre no canto direito. Tocar nos LEDs também marca o Tap Tempo, e tocar no rótulo **BPM** devolve o andamento original do style.

Escolher é tocar no próprio LCD: tocar no **nome do style** abre a lista de styles direto; tocar nos **nomes dos kits** abre a escolha dos kits dos dois canais. Logo abaixo do LCD, uma fileira discreta de quatro botões do mesmo tamanho leva aos destinos: **Import** (importa `.style` e `.kit`, juntos se quiser), **Soundcheck** (passagem de som), **Learn** (teclas do computador e pedal MIDI) e **Library** (última gravação, styles e kits salvos). O botão **REC**, sozinho no topo, grava a performance. Os pads de performance ocupam o resto da tela, do tamanho que a mão conhece.

[↑ Voltar ao sumário](#sumario)

<a id="soundcheck"></a>

## Soundcheck

Passagem de som de verdade, numa tela própria: o botão **Soundcheck** abre o kit num **teclado vertical**, peça por peça, cada tecla com o nome do sample do jeito que o criador do kit escreveu. Tecla acesa tem som; tecla apagada, não. Toque para ouvir só aquela peça — a **velocity segue a posição do toque na tecla**, da esquerda fraca para a direita forte — sem tocar variação nenhuma e sem entrar na gravação. O seletor **Rhythm/SubRhythm** troca o canal conferido, mantendo a posição da rolagem para comparar a mesma peça nos dois kits. É assim que se descobre, antes do show, o surdo embolado, a peça faltando ou o chimbal que não corta.

Na mesma tela ficam os **volumes dos canais** Rhythm e SubRhythm e o **EQ global** — ajuste de antes de tocar, não de durante: ao vivo, quem manda é o volume do celular. O botão voltar do Android fecha o Soundcheck e devolve você à tela de performance.

<a id="eq-global"></a>

### EQ global

Cinco faders verticais para adaptar o som ao ambiente e à caixa de som, sem mexer nos samples do kit:

- **Highpass** (20–300 Hz): corta o ronco de sala fechada e o excesso de grave que embaralha
- **Graves** (100 Hz), **Médios** (1 kHz) e **Agudos** (8 kHz): ±15 dB cada
- **Lowpass** (3–20 kHz): amacia caixa áspera ou prato estridente

O EQ fica na saída, depois dos volumes: vale para **Rhythm e SubRhythm juntos**, fica **salvo no aparelho** e continua valendo ao trocar de kit ou style. **Dois toques rápidos** num fader zeram só aquela banda; o botão **Zerar EQ** volta tudo ao neutro. Dica de passagem de som: comece pelo highpass subindo até o bumbo firmar sem perder peso, e só depois mexa nas bandas.

[↑ Voltar ao sumário](#sumario)

<a id="compatibilidade-o-que-funciona-e-o-que-ainda-nao"></a>

## Compatibilidade: o que funciona e o que ainda não

Transparência para quem cria conteúdo: o OpenArranger é um instrumento leve e focado, não um sampler completo nem um arranjador de teclado.

**Funciona hoje**

- Styles `.style` (MIDI Tipo 0 + `style.json`) com Main A–D, Fill In A–D, até 16 viradas contextuais (AA–DD), Intro A–C, Ending A–C, Break e até 4 Breaks contextuais
- Kits `.kit` com um ou mais SFZ e amostras WAV ou FLAC, uma amostra por nota
- Opcodes SFZ: `default_path`, `volume`, `tune`, `loop_mode`/`loop_start`/`loop_end`, `group`/`off_by` (choke) e `key`/`sample` — ver [Opcodes SFZ suportados](#opcodes-sfz-suportados)
- Pedal MIDI Bluetooth (BLE-MIDI) e USB, teclado do computador, tela — tudo com Learn
- Gravação da performance e exportação em MIDI quantizado
- Funciona offline depois da primeira abertura (PWA); instalar na tela inicial é opcional

**Ainda não funciona (não conte com isso ao criar conteúdo)**

- **Camadas de velocity e round-robin no SFZ** (`lovel`/`hivel`, `seq_length`/`seq_position`, `lorand`/`hirand`): o tocador usa **uma região por nota** e ignora as demais. Prepare o kit com a camada mais forte de cada peça; a dinâmica vem da velocity das notas do style
- **Efeitos SFZ** (reverb, chorus, filtros por região, envelope completo): ignorados. Se o som precisa de efeito, grave o efeito na própria amostra
- **Faixas de nota** (`lokey`/`hikey` esticando uma amostra): use `key` nota a nota
- **Acompanhamento harmônico** (baixo, acordes, pads seguindo a harmonia): fora do escopo — o OpenArranger é bateria e percussão, e é nisso que ele quer ser bom
- **Editor de MIDI dentro do app:** crie e edite na sua DAW; o app é para tocar
- **Sincronia com transport de DAW** (MIDI Clock): ainda não; o andamento é do app (BPM, Tap Tempo, ReSync)
- **iPhone/iPad:** o Safari não oferece Web MIDI nem Web Bluetooth, então pedal não conecta; a tela funciona

[↑ Voltar ao sumário](#sumario)

<a id="kit-de-som-kit"></a>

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

<a id="opcodes-sfz-suportados"></a>

### Opcodes SFZ suportados

#### `<control>`

- `default_path`

#### `<global>`, `<master>`, `<group>` e `<region>`

- `volume` (dB) e `tune` (cents) — somam entre os níveis
- `loop_mode` (`one_shot`, `loop_continuous`, `loop_sustain`), `loop_start` e `loop_end`

#### `<group>` e `<region>`

- `group`
- `off_by` (choke na semântica padrão SFZ: a região é silenciada quando toca uma região com `group` igual ao `off_by` dela, ex.: hi-hat aberto cortado pelo fechado)

#### `<region>`

- `key`
- `sample`

<a id="exemplo"></a>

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
<region> key=42 sample=42 Hi-Hat Closed.wav group=2
<region> key=43 sample=43 Floor Tom H.wav
<region> key=44 sample=44 Hi-Hat Pedal.wav group=2
<region> key=45 sample=45 Low Tom.wav
<region> key=46 sample=46 Hi-Hat Open.wav off_by=2
```

> **Choke do hi-hat:** o `off_by` fica na peça que morre. O aberto (46) declara `off_by=2` — "quem me corta é o grupo 2" — e o fechado e o pedal são o `group=2`. Assim o fechado corta o aberto, mas o aberto não corta nada e batidas abertas seguidas somam, como num prato de verdade. É a semântica padrão do SFZ, a mesma do sfizz: o mesmo `.kit` se comporta igual dentro e fora do app.

Qualquer outro opcode é ignorado silenciosamente — o kit carrega, mas o efeito não acontece. Ver [Compatibilidade](#compatibilidade-o-que-funciona-e-o-que-ainda-nao).

[↑ Voltar ao sumário](#sumario)

<a id="kit-de-fabrica"></a>

## Kit de Fábrica

O OpenArranger já vem com um kit de bateria e percussão e dois styles de demonstração — **8Beat** (animado) e **16Beat** (lento, para baladas), os dois com viradas contextualizadas preenchidas. Na primeira abertura, eles são semeados na biblioteca do aparelho, inclusive para quem já usava o app: quando sai uma versão nova do conteúdo de fábrica, ela substitui a de mesmo nome sem duplicar a biblioteca e sem trocar o que você estava tocando. Como qualquer item importado, podem ser excluídos — e excluídos, não voltam sozinhos.

**Apagou sem querer?** Baixe os arquivos de fábrica e importe de novo pelo botão **Import**, como qualquer arquivo:

- [NakedDrumKit.kit](https://raw.githubusercontent.com/realsigmamusic/openarranger/main/factory/NakedDrumKit.kit) — kit de fábrica (bateria + percussão)
- [8Beat.style](https://raw.githubusercontent.com/realsigmamusic/openarranger/main/factory/8Beat.style) — style rápido
- [16Beat.style](https://raw.githubusercontent.com/realsigmamusic/openarranger/main/factory/16Beat.style) — style lento

O kit de fábrica traz dois SFZ que dividem as mesmas amostras e diferem na caixa e na afinação dos tons:

- **NakedDrumKit1** — caixa Ayotte 14"×5" silver sparkle
- **NakedDrumKit2** — caixa Pearl 13"×6,5" Joey Jordison

O kit traz bateria completa e percussão seguindo o mapa GM2 — 47 das 61 notas do mapa: square click (32), metronome click (33), metronome bell (34), hand clap (39), tambourine (54), cowbell (56), vibraslap (58), bongôs (60/61), congas (62–64), agogô (67/68), cabasa (69), apitos de samba (71/72), claves (75), wood block (76/77), triângulo (80/81), shaker (82), jingle bells (83) e bell tree (84), além de sticks (31) e side stick (37). Os dois SFZ já trazem canais nomeados com `<master>` e `master_label` (Kick, Snare, Hi-Hat, Toms, Cymbals, Percussion), preparando o caminho para um mixer por peça. As amostras de bateria são do [Naked Drums](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums), de Wilkinson Audio (SFZ por kinwie), sob licença CC BY 4.0 — ver [Licença e Créditos](#licenca-e-creditos). Para o kit de fábrica, foi selecionada uma amostra por nota, com remap para o padrão General MIDI, equalização e volumes calibrados diretamente nas amostras e conversão para FLAC.

---

[↑ Voltar ao sumário](#sumario)

<a id="estilo-style"></a>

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

[↑ Voltar ao sumário](#sumario)

<a id="arquivo-midi"></a>

## Arquivo MIDI

O arquivo MIDI deve ser do **Tipo 0**.

Pode conter um ou mais canais. Normalmente utiliza-se:

- Canal 10 para bateria;
- Canal 9 para percussão.

Entretanto, qualquer canal pode ser utilizado desde que seja informado corretamente no `style.json`.

<a id="informacoes-ignoradas"></a>

### Informações ignoradas

O OpenArranger **não utiliza** informações presentes no arquivo MIDI como:

- BPM;
- Time Signature;
- Markers;
- Program Change;
- Control Change.

Essas informações devem ser definidas no arquivo `style.json`.

---

[↑ Voltar ao sumário](#sumario)

<a id="stylejson"></a>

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

<a id="exemplo"></a>

### Exemplo

```json
{
  "name": "8Beat",
  "timeSignature": [4, 4],
  "bpm": 120,
  "Rhythm": 10,
  "subRhythm": 9,
  "RhythmKit": "NakedDrumKit1.sfz",
  "subRhythmKit": "NakedDrumKit2.sfz",
  "sections": {
    "Main A": { "startBar": 2, "endBar": 4 },
    "Main B": { "startBar": 4, "endBar": 6 },
    "Main C": { "startBar": 6, "endBar": 8 },
    "Main D": { "startBar": 8, "endBar": 10 },
    "Fill In AA": { "startBar": 10, "endBar": 11 },
    "Fill In BB": { "startBar": 11, "endBar": 12 },
    "Fill In CC": { "startBar": 12, "endBar": 13 },
    "Fill In DD": { "startBar": 13, "endBar": 14 },
    "Intro A": { "startBar": 14, "endBar": 15 },
    "Intro B": { "startBar": 15, "endBar": 19 },
    "Intro C": { "startBar": 19, "endBar": 23 },
    "Ending A": { "startBar": 23, "endBar": 24 },
    "Ending B": { "startBar": 24, "endBar": 29 },
    "Ending C": { "startBar": 29, "endBar": 37 },
    "Break": { "startBar": 37, "endBar": 38 }
  }
}
```

<a id="viradas-e-breaks-contextualizados-opcional"></a>

### Viradas e Breaks contextualizados (opcional)

Além das viradas padrão (`Fill In A` a `Fill In D`) e do `Break` único, o `style.json` aceita opcionalmente:

- **Até 16 viradas contextuais (`Fill In AA` até `Fill In DD`):** executadas conforme a variação de origem e a variação de destino (ex.: `Fill In AB` ao sair de `Main A` para `Main B`).
- **Até 4 Breaks contextuais (`Break A` até `Break D`):** um Break específico para cada variação ativa.

O criador pode definir apenas as transições desejadas diretamente em `sections` (ou nos blocos opcionais `transitions` e `breaks`). Quando uma combinação específica não existe no estilo, o OpenArranger aplica fallback automático para a virada da variação de destino/origem ou para o formato legado (`Fill In A`–`D` e `Break`).

---

<a id="beatunit"></a>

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

[↑ Voltar ao sumário](#sumario)

<a id="link-de-kits-por-style"></a>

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

<a id="criando-o-link-no-reaper"></a>

### Criando o link no REAPER

Com o script `exportStyleJSON.lua`, o link nasce do **nome da pista**: nomeie a pista de cada canal com o nome do kit que você está ouvindo (ex.: `NakedDrumKit1`, com ou sem a extensão `.sfz`) e o exportador escreve `RhythmKit`/`subRhythmKit` no JSON. Pista sem nome não cria link nenhum.

---

[↑ Voltar ao sumário](#sumario)

<a id="boas-praticas-para-criacao-de-styles"></a>

## Boas práticas para criação de styles

- Utilize **Markers** na DAW para facilitar futuras edições, mesmo que o OpenArranger os ignore.
- Recomenda-se que **Fills** e **Breaks** tenham apenas um compasso.
- **Intros** e **Endings** podem ter qualquer duração.
- As seções **Main** funcionam melhor com dois ou mais compassos, embora um compasso também seja permitido.
- Para um resultado mais natural, coloque o prato de ataque no último instante do compasso anterior, com duração mínima, criando a sensação de que ele ocorre no início do compasso seguinte.

---

[↑ Voltar ao sumário](#sumario)

<a id="boas-praticas-para-criacao-de-kits"></a>

## Boas práticas para criação de kits

- **Uma amostra por nota, a mais forte:** como ainda não há camadas de velocity, escolha a camada `ff` de cada peça e deixe a dinâmica para a velocity das notas do style. Normalize os volumes entre as peças para o kit já nascer equilibrado, sem depender de `volume=` em cada região.
- **General MIDI como mapa:** quem recebe seu kit espera bumbo no 36, caixa no 38/40, hi-hat em 42/44/46 e percussão nas notas GM. Mapa fora do padrão só confunde quem importa.
- **Silêncio antes do ataque:** deixe uns 15 ms de silêncio no começo de cada amostra. Sem isso, o fade-in de alguns tocadores SFZ come o primeiro golpe, e a peça soa atrasada ou fraca justamente na primeira batida.
- **Ataque íntegro:** amostra cortada no ataque (pico em menos de 1 ms) soa como clique, não como tambor. Se for editar, preserve a subida natural do golpe.
- **EQ e volume na amostra:** em vez de depender de opcode, asse a equalização e o volume percebido direto no arquivo — é o que o kit de fábrica faz, e o som fica igual em qualquer tocador.
- **FLAC mono** mantém o `.kit` leve para celular sem perder qualidade audível em peça de bateria; WAV também funciona.
- **Choke só onde é físico:** hi-hat aberto/fechado é o par clássico, e o `off_by` vai na peça que morre, apontando para o `group` de quem corta. Grupo que ninguém declara no `off_by` não faz nada — não organize grupos que não pagam aluguel.
- **Licença das amostras:** só distribua kit com amostras que você gravou ou cuja licença permite redistribuição, e credite a fonte no SFZ. Amostra extraída de teclado, plugin ou biblioteca comercial não vira sua porque você converteu o formato.

[↑ Voltar ao sumário](#sumario)

<a id="dicas-de-palco-e-solucao-de-problemas"></a>

## Dicas de palco e solução de problemas

- **Antes de tocar:** conecte o pedal, confira o style e o kit dos dois canais, e deixe o volume do celular no máximo — controle o nível no [Soundcheck](#soundcheck), no EQ global e nos volumes Rhythm/SubRhythm.
- **Não recarregue a página no meio do show:** recarregar para a música e desconecta o pedal Bluetooth. Para atualizar o app, use o botão **Atualizar o app** no **i**, fora do palco.
- **O pedal Bluetooth não aparece na lista:** desligue e ligue o pedal para ele anunciar de novo, feche o aplicativo do fabricante se estiver conectado, e não pareie o pedal nas configurações do celular — a conexão é feita de dentro do app.
- **Sem som ao abrir:** toque em qualquer botão uma vez; navegadores só liberam o áudio depois de um gesto. Se um canal estiver mudo, confira os kits escolhidos no LCD e os volumes Rhythm/SubRhythm no Soundcheck.
- **Apaguei o kit/style de fábrica:** baixe de novo pelos links em [Kit de Fábrica](#kit-de-fabrica) e importe pelo botão **Import**. Não precisa resetar o app.
- **A virada entrou no compasso errado:** é para isso que existe o [Cancel](#cancel) — e considere quantização de meio compasso, que perdoa clique atrasado sem perder a intenção.
- **A cantora quebrou o compasso:** [ReSync](#resync) na metade do compasso, sem parar a música.
- **Som embolado na sala:** suba o highpass do EQ e baixe os graves antes de mexer no volume; som áspero pede agudos para baixo ou lowpass fechando.

[↑ Voltar ao sumário](#sumario)

<a id="licenca-e-creditos"></a>

## Licença e Créditos

Este projeto é distribuído sob a Licença MIT.

Veja o arquivo **LICENSE**.

<a id="creditos"></a>

### Créditos

- Utilitário de ícones maskable por NotWoods
- JSZip
- Amostras do kit de fábrica: [Naked Drums](https://github.com/sfzinstruments/WilkinsonAudio.NakedDrums), de Wilkinson Audio, SFZ por kinwie, sob licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Alterações feitas: seleção de uma amostra por nota, remap para General MIDI, equalização e volumes calibrados nas amostras e conversão para FLAC.
- Amostras de percussão do kit de fábrica (sticks, sidestick, hand clap, tambourine, cowbell, vibraslap, bongôs, congas, agogô, cabasa, apitos de samba, claves, wood block, triângulo, shaker, jingle bells e bell tree): [VCSL](https://github.com/sgossner/VCSL), de Versilian Studios, e [FreePats World Percussion](https://github.com/freepats/world-percussion), em domínio público (CC0). Alterações feitas: seleção de uma amostra por nota, remap para o mapa GM2, equalização e volumes calibrados nas amostras e conversão para FLAC.
- Cliques sintéticos do kit de fábrica (square click, metronome click e metronome bell): gerados para o projeto, sem amostras de terceiros.

[↑ Voltar ao sumário](#sumario)