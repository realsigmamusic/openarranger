-- ExportStyleJSON.lua
-- Gera o style.json do OpenArranger com base nos marcadores do projeto.
-- Suporta até 16 viradas contextuais (Fill In AA..DD), até 4 Breaks (Break A..D)
-- e mantém retrocompatibilidade total com Fill In A..D e Break único.

local proj = 0

reaper.Undo_BeginBlock()

local _, full_path = reaper.EnumProjects(proj, "")
if not full_path or full_path == "" then
  reaper.ShowMessageBox("Salve o projeto antes de rodar o script.", "Erro", 0)
  return
end

local proj_dir  = full_path:match("^(.*)[/\\][^/\\]+$") or "."
local proj_file = full_path:match("[/\\]([^/\\]+)$") or full_path
local proj_name = proj_file:match("(.+)%.[^.]+$") or proj_file

-- BPM e fórmula de compasso
local bpm, _ = reaper.GetProjectTimeSignature2(proj)
local num, denom = 4, 4
if reaper.CountTempoTimeSigMarkers(proj) > 0 then
  local ok, _, _, _, ts_bpm, ts_num, ts_denom = reaper.GetTempoTimeSigMarker(proj, 0)
  if ok then
    if ts_bpm  and ts_bpm  > 0 then bpm   = ts_bpm  end
    if ts_num  and ts_num  > 0 then num   = ts_num  end
    if ts_denom and ts_denom > 0 then denom = ts_denom end
  end
end

-- Normalização de marcadores (preserva Fill In AA..DD e Break A..D)
local function normalize_marker_name(name)
  local trimmed = name:match("^%s*(.-)%s*$")
  local lower = trimmed:lower()

  -- Remove marcadores técnicos internos de SFF/SInt
  if lower:match("sint") or lower:match("sff") then
    return nil
  end

  -- Fill In contextual: "fill in ab", "fill ab", "fill_ab" -> "Fill In AB"
  local orig, dest = lower:match("^fill[%s_%-]*i?n?[%s_%-]*([a-d])([a-d])$")
  if orig and dest then
    return "Fill In " .. orig:upper() .. dest:upper()
  end

  -- Fill In simples legado: "fill in a", "fill a" -> "Fill In A"
  local single_fill = lower:match("^fill[%s_%-]*i?n?[%s_%-]*([a-d])$")
  if single_fill then
    return "Fill In " .. single_fill:upper()
  end

  -- Break contextual: "break a", "break_b" -> "Break A"
  local brk_var = lower:match("^break[%s_%-]*([a-d])$")
  if brk_var then
    return "Break " .. brk_var:upper()
  end

  -- Break simples legado
  if lower == "break" then
    return "Break"
  end

  -- Main A..D
  local main_var = lower:match("^main[%s_%-]*([a-d])$")
  if main_var then
    return "Main " .. main_var:upper()
  end

  -- Intro A..C
  local intro_var = lower:match("^intro[%s_%-]*([a-c])$")
  if intro_var then
    return "Intro " .. intro_var:upper()
  end

  -- Ending A..C
  local ending_var = lower:match("^ending[%s_%-]*([a-c])$")
  if ending_var then
    return "Ending " .. ending_var:upper()
  end

  return trimmed
end

-- 1. LIMPEZA E PADRONIZAÇÃO DOS MARCADORES
local retval, num_markers, num_regions = reaper.CountProjectMarkers(proj)

for i = num_markers + num_regions - 1, 0, -1 do
  local retval, isrgn, pos, rgnend, name, markr_id = reaper.EnumProjectMarkers(i)
  if not isrgn then
    local normalized = normalize_marker_name(name)
    if normalized == nil then
      reaper.DeleteProjectMarker(proj, markr_id, false)
    elseif normalized ~= name then
      reaper.SetProjectMarker(markr_id, false, pos, rgnend, normalized)
    end
  end
end

-- 2. LEITURA DOS MARCADORES PARA O JSON
local markers = {}
retval, num_markers, num_regions = reaper.CountProjectMarkers(proj)

-- A enumeração mistura marcadores e regiões no mesmo índice: percorrer o total.
for i = 0, num_markers + num_regions - 1 do
  local retval, isrgn, pos, rgnend, name, markr_id = reaper.EnumProjectMarkers(i)
  if not isrgn and name ~= "" then
    -- beats = posição dentro do compasso; measures = compassos completos antes dele.
    local beats, measures, cml = reaper.TimeMap2_timeToBeats(proj, pos)
    local bar_num = math.floor(measures) + 1
    -- Marcador colado no fim do compasso (ex.: importado um fio antes da barra)
    -- pertence ao compasso seguinte, não ao atual.
    if cml and cml > 0 and beats > cml - 0.05 then
      bar_num = bar_num + 1
    end
    table.insert(markers, { name = name, bar = bar_num, pos = pos })
  end
end

-- Sem confiar na ordem de enumeração: ordenar pela posição no projeto.
table.sort(markers, function(a, b) return a.pos < b.pos end)

-- Seções são sequenciais e têm no mínimo 1 compasso. Se dois marcadores caem
-- no mesmo compasso (ex.: Intro A e Intro B ambos no compasso 14, gerando uma
-- Intro A de comprimento zero), um compasso se perdeu na leitura: deslocar
-- esse marcador e todos os seguintes, preservando o comprimento das seções.
local bar_offset = 0
local prev_bar = nil
for _, m in ipairs(markers) do
  m.bar = m.bar + bar_offset
  if prev_bar and m.bar <= prev_bar then
    local shift = (prev_bar + 1) - m.bar
    bar_offset = bar_offset + shift
    m.bar = m.bar + shift
  end
  prev_bar = m.bar
end

-- 2.5 BUSCA DE CANAIS MIDI UTILIZADOS
local used_channels = {}
local channel_track_name = {} -- canal (base 1) -> nome da pista (link de kit: nome = arquivo .sfz)
local num_tracks = reaper.CountTracks(proj)

for i = 0, num_tracks - 1 do
  local track = reaper.GetTrack(proj, i)
  local _, track_name = reaper.GetTrackName(track)
  local num_items = reaper.CountTrackMediaItems(track)
  
  for j = 0, num_items - 1 do
    local item = reaper.GetTrackMediaItem(track, j)
    local take = reaper.GetActiveTake(item)
    
    -- Verifica se o take existe e se é um item MIDI
    if take and reaper.TakeIsMIDI(take) then
      local _, notecnt = reaper.MIDI_CountEvts(take)
      
      -- Varre todas as notas do item para extrair o canal
      for k = 0, notecnt - 1 do
        local _, _, _, _, _, chan = reaper.MIDI_GetNote(take, k)
        -- O Reaper usa base 0 (0-15), nós salvamos em base 1 (1-16)
        used_channels[chan + 1] = true
        if not channel_track_name[chan + 1] then
          channel_track_name[chan + 1] = track_name
        end
      end
    end
  end
end

-- Converte a tabela (que funciona como um 'Set' para evitar repetição) em um array ordenado
local channels_list = {}
for ch, _ in pairs(used_channels) do
  table.insert(channels_list, ch)
end
table.sort(channels_list)

-- Fallback de segurança: se o projeto estiver totalmente sem notas, assume canal 10
if #channels_list == 0 then
  table.insert(channels_list, 10)
end

-- Mapeia: maior canal = Rhythm, menor canal = subRhythm
local rhythm_ch    = channels_list[#channels_list]
local subrhythm_ch = channels_list[1]

-- 3. GERAÇÃO DO JSON
local is_compound = (denom == 8 and (num == 6 or num == 9 or num == 12))

local final_bpm = bpm
if is_compound then
  final_bpm = bpm / 1.5
end

local lines = {}
table.insert(lines, '{')
table.insert(lines, string.format('  "name": "%s",', proj_name))
table.insert(lines, string.format('  "timeSignature": [%d, %d],', num, denom))
table.insert(lines, string.format('  "bpm": %d,', math.floor(final_bpm + 0.5)))

if is_compound then
  table.insert(lines, '  "beatUnit": "4.",')
end

-- Injeta os canais dinâmicos aqui
if #channels_list > 1 then
  table.insert(lines, string.format('  "Rhythm": %d,', rhythm_ch))
  table.insert(lines, string.format('  "subRhythm": %d,', subrhythm_ch))
else
  table.insert(lines, string.format('  "Rhythm": %d,', rhythm_ch))
end

-- Link de kits: o nome da pista é o nome do kit (ex: "NakedDrumKit1" ou
-- "NakedDrumKit1.sfz" -- a extensão é opcional e entra sozinha se faltar).
-- O style declara esse kit e o app o seleciona sozinho ao trocar de style.
-- Pista sem nome não cria link nenhum.
local function kit_link_line(field, ch)
  local name = channel_track_name[ch]
  if name then name = name:match("^%s*(.-)%s*$") end
  if name and name ~= "" then
    if not name:lower():match("%.sfz$") then name = name .. ".sfz" end
    local escaped = name:gsub('\\', '\\\\'):gsub('"', '\\"')
    table.insert(lines, string.format('  "%s": "%s",', field, escaped))
  end
end
kit_link_line("RhythmKit", rhythm_ch)
if #channels_list > 1 then
  kit_link_line("subRhythmKit", subrhythm_ch)
end

table.insert(lines, '  "sections": {')

for i, m in ipairs(markers) do
  local end_bar = markers[i+1] and markers[i+1].bar or (m.bar + 1)
  local comma = i < #markers and "," or ""
  table.insert(lines, string.format(
    '    "%s": { "startBar": %d, "endBar": %d }%s',
    m.name, m.bar, end_bar, comma
  ))
end

table.insert(lines, '  }')
table.insert(lines, '}')

-- 4. SALVAR O ARQUIVO
local json_str = table.concat(lines, "\n")
local out_file = proj_dir .. "/" .. proj_name .. ".json"
local f = io.open(out_file, "w")
if f then
  f:write(json_str)
  f:close()
  reaper.ShowMessageBox("Marcadores padronizados e JSON gerado com sucesso!", "OpenArranger", 0)
else
  reaper.ShowMessageBox("Erro ao salvar arquivo JSON.", "Erro", 0)
end

reaper.Undo_EndBlock("Exportar JSON do OpenArranger", -1)




