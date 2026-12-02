export type ColorPresetId = 'gold' | 'cyan' | 'class' | 'emerald' | 'rose' | 'custom';
export type HighlightStyleMode = 'gradient' | 'solid';
export type FontOutlineMode = '' | 'OUTLINE' | 'THICKOUTLINE';

export interface AddonConfig {
  enabled: boolean;
  styleMode: HighlightStyleMode;
  colorPreset: ColorPresetId;
  customHex: string;
  alpha: number; // 0.25 to 0.90
  backdropHex: string;
  backdropAlpha: number; // 0.40 to 1.00
  fontName: string;
  fontSize: number; // 10 to 18
  fontOutline: FontOutlineMode;
  showBorder: boolean;
  showLeftBar: boolean;
  showMarker: boolean;
  pinSelfAlways: boolean;
  showScoreboardButton: boolean;
}

export interface ColorPreset {
  id: ColorPresetId;
  label: string;
  hex: string;
  r: number;
  g: number;
  b: number;
  luaKey: string;
}

export const COLOR_PRESETS: ColorPreset[] = [
  { id: 'gold', label: 'Золотой', hex: '#F5B82E', r: 0.96, g: 0.72, b: 0.18, luaKey: 'gold' },
  { id: 'cyan', label: 'Бирюзовый', hex: '#22D3EE', r: 0.13, g: 0.83, b: 0.93, luaKey: 'cyan' },
  { id: 'class', label: 'Цвет класса', hex: '#FF7C0A', r: 1.0, g: 0.49, b: 0.04, luaKey: 'class' },
  { id: 'emerald', label: 'Изумрудный', hex: '#34D399', r: 0.20, g: 0.83, b: 0.60, luaKey: 'green' },
  { id: 'rose', label: 'Алый', hex: '#FB7185', r: 0.98, g: 0.44, b: 0.52, luaKey: 'red' },
];

export const BACKDROP_PRESETS = [
  { id: 'slate', label: 'Тёмный графит', hex: '#0D121A' },
  { id: 'black', label: 'Глубокий чёрный', hex: '#050608' },
  { id: 'olive', label: 'Под тон таблицы', hex: '#161D10' },
];

export const LSM_FONT_SUGGESTIONS = [
  'По умолчанию',
  'PT Sans Narrow',
  'Expressway',
  'Friz Quadrata TT',
  'Arial Narrow',
  'Fira Sans',
  'Ubuntu',
];

export function hexToRgbNormalized(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 0.96, g: 0.72, b: 0.18 };
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return {
    r: Number(r.toFixed(2)),
    g: Number(g.toFixed(2)),
    b: Number(b.toFixed(2)),
  };
}

export function resolvePreviewColor(config: AddonConfig): { hex: string; r: number; g: number; b: number } {
  if (config.colorPreset === 'custom') {
    const rgb = hexToRgbNormalized(config.customHex);
    return { hex: config.customHex, ...rgb };
  }
  const found = COLOR_PRESETS.find((p) => p.id === config.colorPreset) ?? COLOR_PRESETS[0];
  return { hex: found.hex, r: found.r, g: found.g, b: found.b };
}

export function generateTocContent(): string {
  return [
    '## Interface: 16001',
    '## AllowLoadGameType: standard, camelot',
    '## Title: BG Self Highlight',
    '## Notes: Подсветка строки в таблице БГ и финале, закрепление внизу, выбор шрифта (LSM) и цвета подложки',
    '## Author: Community',
    '## Version: 1.4.0',
    '## OptionalDeps: LibSharedMedia-3.0',
    '## SavedVariables: BGSelfHighlightDB',
    '',
    'BGSelfHighlight.lua',
    '',
  ].join('\n');
}

export function generateLuaContent(config: AddonConfig): string {
  const { r, g, b } = resolvePreviewColor(config);
  const bgRgb = hexToRgbNormalized(config.backdropHex);
  const alphaStr = config.alpha.toFixed(2);
  const bgAlphaStr = config.backdropAlpha.toFixed(2);
  const useClassColor = config.colorPreset === 'class';
  const safeFontName = config.fontName.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

  return `local ADDON_NAME = ...
local LSM = LibStub and LibStub("LibSharedMedia-3.0", true)

local DEFAULTS = {
    _ver = 3,
    enabled = ${config.enabled ? 'true' : 'false'},
    styleMode = "${config.styleMode}",
    useClassColor = ${useClassColor ? 'true' : 'false'},
    r = ${r.toFixed(2)},
    g = ${g.toFixed(2)},
    b = ${b.toFixed(2)},
    alpha = ${alphaStr},
    backdropR = ${bgRgb.r.toFixed(2)},
    backdropG = ${bgRgb.g.toFixed(2)},
    backdropB = ${bgRgb.b.toFixed(2)},
    backdropAlpha = ${bgAlphaStr},
    fontName = "${safeFontName}",
    fontSize = ${config.fontSize},
    fontOutline = "${config.fontOutline}",
    showBorder = ${config.showBorder ? 'true' : 'false'},
    showLeftBar = ${config.showLeftBar ? 'true' : 'false'},
    showMarker = ${config.showMarker ? 'true' : 'false'},
    pinSelfAlways = ${config.pinSelfAlways ? 'true' : 'false'},
    showScoreboardButton = ${config.showScoreboardButton ? 'true' : 'false'},
}

local db = {}
for k, v in pairs(DEFAULTS) do
    db[k] = v
end

local RefreshAll
local UpdateScoreboardButtons
local ToggleOptionsFrame

local BUILTIN_FONTS = {
    { name = "По умолчанию", path = nil },
    { name = "Standard Text", path = STANDARD_TEXT_FONT or "Fonts\\\\FRIZQT__.TTF" },
    { name = "Friz Quadrata", path = "Fonts\\\\FRIZQT__.TTF" },
    { name = "Arial Narrow", path = "Fonts\\\\ARIALN.TTF" },
    { name = "Morpheus", path = "Fonts\\\\MORPHEUS.TTF" },
    { name = "Skurri", path = "Fonts\\\\SKURRI.TTF" },
}

local function GetLSM()
    if not LSM and LibStub then
        LSM = LibStub("LibSharedMedia-3.0", true)
    end
    return LSM
end

local function GetSelectedFontPath()
    local name = db.fontName
    if not name or name == "" or name == "По умолчанию" then
        return nil
    end
    local lsm = GetLSM()
    if lsm and lsm.Fetch then
        local path = lsm:Fetch("font", name, true)
        if path then
            return path
        end
    end
    for _, item in ipairs(BUILTIN_FONTS) do
        if item.name == name and item.path then
            return item.path
        end
    end
    return nil
end

local function GetAvailableFonts()
    local list = { "По умолчанию" }
    local seen = { ["По умолчанию"] = true }
    local lsm = GetLSM()
    if lsm and lsm.List then
        local lsmFonts = lsm:List("font")
        if type(lsmFonts) == "table" then
            for _, fname in ipairs(lsmFonts) do
                if not seen[fname] then
                    seen[fname] = true
                    list[#list + 1] = fname
                end
            end
        end
    else
        for _, item in ipairs(BUILTIN_FONTS) do
            if item.path and not seen[item.name] then
                seen[item.name] = true
                list[#list + 1] = item.name
            end
        end
    end
    return list
end

local function FetchFontPathByName(name)
    if not name or name == "По умолчанию" then
        return STANDARD_TEXT_FONT or "Fonts\\\\FRIZQT__.TTF"
    end
    local lsm = GetLSM()
    if lsm and lsm.Fetch then
        local path = lsm:Fetch("font", name, true)
        if path then
            return path
        end
    end
    for _, item in ipairs(BUILTIN_FONTS) do
        if item.name == name and item.path then
            return item.path
        end
    end
    return STANDARD_TEXT_FONT or "Fonts\\\\FRIZQT__.TTF"
end

local function IsSecret(val)
    return issecretvalue and issecretvalue(val)
end

local function CleanName(text)
    if type(text) ~= "string" or IsSecret(text) then
        return nil
    end
    local s = text:gsub("|c%x%x%x%x%x%x%x%x", ""):gsub("|r", ""):gsub("|T.-|t", ""):gsub("|A.-|a", "")
    return s:match("^%s*(.-)%s*$")
end

local function MatchesPlayerName(rawName)
    local clean = CleanName(rawName)
    if not clean or clean == "" then
        return false
    end

    local shortName = UnitName("player")
    if not shortName or IsSecret(shortName) then
        return false
    end

    if clean == shortName then
        return true
    end

    local fullName = GetUnitName and GetUnitName("player", true)
    if fullName and not IsSecret(fullName) and clean == fullName then
        return true
    end

    local stripped = clean:match("^([^%-]+)")
    return stripped == shortName
end

local function IsSelfData(data)
    if type(data) ~= "table" then
        return false
    end

    local playerGUID = UnitGUID("player")
    if data.guid and not IsSecret(data.guid) and not IsSecret(playerGUID) then
        return playerGUID ~= nil and data.guid == playerGUID
    end

    if data.isSelf ~= nil and not IsSecret(data.isSelf) then
        return data.isSelf == true
    end

    if data.name and MatchesPlayerName(data.name) then
        return true
    end

    if type(data.index) == "number" and not IsSecret(data.index) and C_PvP and C_PvP.GetScoreInfo then
        local ok, info = pcall(C_PvP.GetScoreInfo, data.index)
        if ok and type(info) == "table" then
            if info.guid and not IsSecret(info.guid) and not IsSecret(playerGUID) then
                return playerGUID ~= nil and info.guid == playerGUID
            end
            if info.name and MatchesPlayerName(info.name) then
                return true
            end
        end
    end

    return false
end

local function IsPlayerRow(rowFrame, elementData)
    if not rowFrame then
        return false
    end

    local data = elementData or (rowFrame.GetElementData and rowFrame:GetElementData())
    if type(data) == "table" then
        local okSelf, res = pcall(IsSelfData, data)
        if okSelf and res then
            return true
        end
    end

    for i = 1, select("#", rowFrame:GetChildren()) do
        local child = select(i, rowFrame:GetChildren())
        if child and child.text and child.text.GetText then
            local ok, txt = pcall(child.text.GetText, child.text)
            if ok and MatchesPlayerName(txt) then
                return true
            end
        end
    end

    for i = 1, select("#", rowFrame:GetRegions()) do
        local region = select(i, rowFrame:GetRegions())
        if region and region.GetObjectType and region:GetObjectType() == "FontString" then
            local ok, txt = pcall(region.GetText, region)
            if ok and MatchesPlayerName(txt) then
                return true
            end
        end
    end

    return false
end

local function GetHighlightRGB()
    if db.useClassColor then
        local _, classFile = UnitClass("player")
        if classFile then
            if C_ClassColor and C_ClassColor.GetClassColor then
                local c = C_ClassColor.GetClassColor(classFile)
                if c then
                    return c.r, c.g, c.b
                end
            elseif RAID_CLASS_COLORS and RAID_CLASS_COLORS[classFile] then
                local c = RAID_CLASS_COLORS[classFile]
                return c.r, c.g, c.b
            end
        end
    end
    return db.r or 0.96, db.g or 0.72, db.b or 0.18
end

local function GetBackdropRGBA()
    return db.backdropR or 0.05, db.backdropG or 0.07, db.backdropB or 0.10, db.backdropAlpha or 1.0
end

local function GetClassRGB(classToken)
    local token = classToken
    if not token or IsSecret(token) then
        local _, playerClass = UnitClass("player")
        token = playerClass
    end
    if token and not IsSecret(token) then
        if C_ClassColor and C_ClassColor.GetClassColor then
            local c = C_ClassColor.GetClassColor(token)
            if c then
                return c.r, c.g, c.b
            end
        elseif RAID_CLASS_COLORS and RAID_CLASS_COLORS[token] then
            local c = RAID_CLASS_COLORS[token]
            return c.r, c.g, c.b
        end
    end
    return 1, 0.82, 0
end

local function ApplyFontToFS(fs, fallbackFontObj)
    if not fs then
        return
    end
    if not fs.__BGOrigFontPath and fs.GetFont then
        local p, s, fl = fs:GetFont()
        fs.__BGOrigFontPath = p
        fs.__BGOrigFontSize = s
        fs.__BGOrigFontFlags = fl
    end

    local customPath = GetSelectedFontPath()
    local targetPath = customPath or fs.__BGOrigFontPath
    if not targetPath and fallbackFontObj and fallbackFontObj.GetFont then
        targetPath = fallbackFontObj:GetFont()
    end
    targetPath = targetPath or STANDARD_TEXT_FONT or "Fonts\\\\FRIZQT__.TTF"

    local targetSize = db.fontSize or fs.__BGOrigFontSize or 12
    local targetFlags = (db.fontOutline ~= nil and db.fontOutline) or (fs.__BGOrigFontFlags or "")
    pcall(fs.SetFont, fs, targetPath, targetSize, targetFlags)
end

local function RestoreOrigFontFS(fs)
    if fs and fs.__BGOrigFontPath and fs.SetFont then
        pcall(fs.SetFont, fs, fs.__BGOrigFontPath, fs.__BGOrigFontSize or 12, fs.__BGOrigFontFlags or "")
    end
end

local function ApplyRowFont(rowFrame, isSelf)
    for i = 1, select("#", rowFrame:GetChildren()) do
        local child = select(i, rowFrame:GetChildren())
        if child and child.text and child.text.SetFont then
            if isSelf and db.enabled then
                ApplyFontToFS(child.text)
            else
                RestoreOrigFontFS(child.text)
            end
        end
    end
end

local function ApplyHighlightVisuals(hl, baseLevel, minAlpha)
    local r, g, b = GetHighlightRGB()
    local alpha = math.max(minAlpha or 0, db.alpha or 0.55)
    local br, bgC, bb, ba = GetBackdropRGBA()

    hl:SetFrameLevel(baseLevel)
    if hl.borderFrame then
        hl.borderFrame:SetFrameLevel(baseLevel + 2)
    end

    if hl.backdrop then
        hl.backdrop:SetColorTexture(br, bgC, bb, ba)
    end

    if db.styleMode == "gradient" and hl.bg.SetGradient and CreateColor then
        hl.bg:SetColorTexture(1, 1, 1, 1)
        hl.bg:SetGradient(
            "HORIZONTAL",
            CreateColor(r, g, b, alpha),
            CreateColor(r, g, b, math.max(0.28, alpha * 0.50))
        )
    else
        hl.bg:SetColorTexture(r, g, b, alpha)
    end

    hl.topLine:SetShown(db.showBorder)
    hl.bottomLine:SetShown(db.showBorder)
    if db.showBorder then
        hl.topLine:SetColorTexture(r, g, b, 0.95)
        hl.bottomLine:SetColorTexture(r, g, b, 0.95)
    end

    hl.leftBar:SetShown(db.showLeftBar)
    if db.showLeftBar then
        hl.leftBar:SetColorTexture(r, g, b, 1.0)
    end

    hl.marker:SetShown(db.showMarker)
    if db.showMarker then
        hl.marker:SetTextColor(r, g, b, 1)
        ApplyFontToFS(hl.marker)
    end
end

local function EnsureHighlight(rowFrame)
    if rowFrame.__BGHighlight then
        return rowFrame.__BGHighlight
    end

    local hl = CreateFrame("Frame", nil, rowFrame)
    hl:SetAllPoints(rowFrame)
    hl:EnableMouse(false)

    -- Настраиваемая подложка фона строки (лежит строго под градиентом подсветки)
    local backdrop = hl:CreateTexture(nil, "BACKGROUND", nil, -6)
    backdrop:SetAllPoints(hl)
    hl.backdrop = backdrop

    local bg = hl:CreateTexture(nil, "BORDER", nil, 1)
    bg:SetAllPoints(hl)
    hl.bg = bg

    local borderFrame = CreateFrame("Frame", nil, hl)
    borderFrame:SetAllPoints(hl)
    borderFrame:EnableMouse(false)
    hl.borderFrame = borderFrame

    local topLine = borderFrame:CreateTexture(nil, "OVERLAY")
    topLine:SetHeight(1)
    topLine:SetPoint("TOPLEFT", hl, "TOPLEFT", 0, 0)
    topLine:SetPoint("TOPRIGHT", hl, "TOPRIGHT", 0, 0)
    hl.topLine = topLine

    local bottomLine = borderFrame:CreateTexture(nil, "OVERLAY")
    bottomLine:SetHeight(1)
    bottomLine:SetPoint("BOTTOMLEFT", hl, "BOTTOMLEFT", 0, 0)
    bottomLine:SetPoint("BOTTOMRIGHT", hl, "BOTTOMRIGHT", 0, 0)
    hl.bottomLine = bottomLine

    local leftBar = borderFrame:CreateTexture(nil, "OVERLAY")
    leftBar:SetWidth(4)
    leftBar:SetPoint("TOPLEFT", hl, "TOPLEFT", 0, 0)
    leftBar:SetPoint("BOTTOMLEFT", hl, "BOTTOMLEFT", 0, 0)
    hl.leftBar = leftBar

    local marker = borderFrame:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    marker:SetPoint("LEFT", hl, "LEFT", 6, 0)
    marker:SetText(">")
    hl.marker = marker

    hl:Hide()
    rowFrame.__BGHighlight = hl
    return hl
end

local function UpdateRow(rowFrame, elementData)
    if not rowFrame then
        return
    end

    local isSelf = db.enabled and IsPlayerRow(rowFrame, elementData)
    ApplyRowFont(rowFrame, isSelf)

    if isSelf then
        local hl = EnsureHighlight(rowFrame)
        ApplyHighlightVisuals(hl, rowFrame:GetFrameLevel(), 0)
        hl:Show()
    elseif rowFrame.__BGHighlight then
        rowFrame.__BGHighlight:Hide()
    end
end

-- Поддержка обоих окон: PVPMatchScoreboard (в бою) и PVPMatchResults (финал БГ)
local function GetTargets()
    local list = {}

    if PVPMatchScoreboard then
        local sb = (PVPMatchScoreboard.Content and PVPMatchScoreboard.Content.ScrollBox)
            or (PVPMatchScoreboard.content and PVPMatchScoreboard.content.scrollBox)
            or PVPMatchScoreboard.ScrollBox
        if sb then
            list[#list + 1] = {
                key = "scoreboard",
                owner = PVPMatchScoreboard,
                sb = sb,
            }
        end
    end

    if PVPMatchResults then
        local sb = (PVPMatchResults.content and PVPMatchResults.content.scrollBox)
            or (PVPMatchResults.Content and PVPMatchResults.Content.ScrollBox)
            or PVPMatchResults.scrollBox
            or PVPMatchResults.ScrollBox
        if sb then
            list[#list + 1] = {
                key = "results",
                owner = PVPMatchResults,
                sb = sb,
            }
        end
    end

    return list
end

-- =========================================================================
-- Закреплённая строка поверх ScrollBox.Shadows (с настраиваемой подложкой и шрифтом)
-- =========================================================================
local function FormatScoreNumber(val)
    if IsSecret(val) then
        return val
    end
    if type(val) ~= "number" then
        return "0"
    end
    if AbbreviateLargeNumbers then
        return AbbreviateLargeNumbers(val)
    elseif AbbreviateNumbers then
        return AbbreviateNumbers(val)
    end
    return tostring(val)
end

local function FindPlayerScoreInfo(sb)
    local inCurrentTab = true
    local dp = sb.GetDataProvider and sb:GetDataProvider()
    if dp then
        inCurrentTab = false
        if dp.FindElementDataByPredicate then
            local ok, found = pcall(dp.FindElementDataByPredicate, dp, function(data)
                return IsSelfData(data)
            end)
            if ok and found then
                inCurrentTab = true
                if type(found) == "table" and found.killingBlows ~= nil then
                    return found
                end
                if type(found) == "table" and type(found.index) == "number" and not IsSecret(found.index) and C_PvP and C_PvP.GetScoreInfo then
                    local okInfo, info = pcall(C_PvP.GetScoreInfo, found.index)
                    if okInfo and info then
                        return info
                    end
                end
            end
        elseif dp.GetSize and dp.Find then
            for i = 1, dp:GetSize() do
                local data = dp:Find(i)
                local okSelf, res = pcall(IsSelfData, data)
                if okSelf and res then
                    inCurrentTab = true
                    if type(data) == "table" and data.killingBlows ~= nil then
                        return data
                    end
                    if type(data) == "table" and type(data.index) == "number" and not IsSecret(data.index) and C_PvP and C_PvP.GetScoreInfo then
                        local okInfo, info = pcall(C_PvP.GetScoreInfo, data.index)
                        if okInfo and info then
                            return info
                        end
                    end
                    break
                end
            end
        end
    end

    if not inCurrentTab then
        return nil
    end

    if C_PvP and C_PvP.GetScoreInfo then
        local total = (GetNumBattlefieldScores and GetNumBattlefieldScores()) or 80
        local playerGUID = UnitGUID("player")
        for i = 1, total do
            local ok, info = pcall(C_PvP.GetScoreInfo, i)
            if not ok or not info then
                break
            end
            if (info.guid and not IsSecret(info.guid) and not IsSecret(playerGUID) and info.guid == playerGUID)
                or (info.name and MatchesPlayerName(info.name)) then
                return info
            end
        end
    end

    return nil
end

local function IsRowClearlyVisibleInBox(rowFrame, sb)
    if not rowFrame or not rowFrame:IsShown() then
        return false
    end
    local rTop, rBottom = rowFrame:GetTop(), rowFrame:GetBottom()
    local sTop, sBottom = sb:GetTop(), sb:GetBottom()
    if not rTop or not rBottom or not sTop or not sBottom then
        return true
    end
    local rowHeight = rTop - rBottom
    return (rTop - rowHeight * 0.5) <= sTop and rBottom >= (sBottom + 22)
end

local function EnsurePinnedRow(owner, sb)
    if sb.__BGPinnedRow then
        return sb.__BGPinnedRow
    end

    local row = CreateFrame("Button", nil, owner)
    row:SetPoint("BOTTOMLEFT", sb, "BOTTOMLEFT", 0, 0)
    row:SetPoint("BOTTOMRIGHT", sb, "BOTTOMRIGHT", 0, 0)
    row:SetHeight(22)
    row:EnableMouse(true)
    row:RegisterForClicks("LeftButtonUp")
    row:SetScript("OnClick", function()
        ToggleOptionsFrame()
    end)

    local textLayer = CreateFrame("Frame", nil, row)
    textLayer:SetAllPoints(row)
    textLayer:EnableMouse(false)
    row.textLayer = textLayer

    local darkEdge = textLayer:CreateTexture(nil, "ARTWORK")
    darkEdge:SetHeight(1)
    darkEdge:SetPoint("BOTTOMLEFT", row, "TOPLEFT", 0, 1)
    darkEdge:SetPoint("BOTTOMRIGHT", row, "TOPRIGHT", 0, 1)
    darkEdge:SetColorTexture(0, 0, 0, 0.9)
    row.darkEdge = darkEdge

    local sep = textLayer:CreateTexture(nil, "OVERLAY")
    sep:SetHeight(2)
    sep:SetPoint("TOPLEFT", row, "TOPLEFT", 0, 1)
    sep:SetPoint("TOPRIGHT", row, "TOPRIGHT", 0, 1)
    row.sep = sep

    row.cells = {}
    row:SetScript("OnEnter", function(self)
        GameTooltip:SetOwner(self, "ANCHOR_TOPLEFT")
        GameTooltip:SetText(UnitName("player") or "Ваш персонаж", 1, 0.82, 0)
        GameTooltip:AddLine("Всегда показывать себя · Нажмите для настроек", 0.85, 0.9, 0.95)
        GameTooltip:Show()
    end)
    row:SetScript("OnLeave", function()
        GameTooltip:Hide()
    end)

    row:Hide()
    sb.__BGPinnedRow = row
    return row
end

local function UpdatePinnedRow(target, selfVisible)
    local owner, sb = target.owner, target.sb
    if not owner or not sb or not owner:IsShown() then
        if sb and sb.__BGPinnedRow then
            sb.__BGPinnedRow:Hide()
        end
        return
    end

    if not db.enabled or not db.pinSelfAlways or selfVisible then
        if sb.__BGPinnedRow then
            sb.__BGPinnedRow:Hide()
        end
        return
    end

    local scoreInfo = FindPlayerScoreInfo(sb)
    if not scoreInfo then
        if sb.__BGPinnedRow then
            sb.__BGPinnedRow:Hide()
        end
        return
    end

    local sampleRow
    if sb.ForEachFrame then
        sb:ForEachFrame(function(frame)
            if not sampleRow and frame and frame:IsShown() then
                sampleRow = frame
            end
        end)
    end
    if not sampleRow then
        if sb.__BGPinnedRow then
            sb.__BGPinnedRow:Hide()
        end
        return
    end

    local rowLeft = sampleRow:GetLeft()
    local rowHeight = math.max(21, sampleRow:GetHeight() or 21)
    if not rowLeft then
        if sb.__BGPinnedRow then
            sb.__BGPinnedRow:Hide()
        end
        return
    end

    local textCells = {}
    for i = 1, select("#", sampleRow:GetChildren()) do
        local child = select(i, sampleRow:GetChildren())
        if child and child:IsShown() and child.text and child:GetLeft() and child:GetWidth() then
            textCells[#textCells + 1] = child
        end
    end
    table.sort(textCells, function(a, b)
        return a:GetLeft() < b:GetLeft()
    end)

    if #textCells == 0 then
        if sb.__BGPinnedRow then
            sb.__BGPinnedRow:Hide()
        end
        return
    end

    local pRow = EnsurePinnedRow(owner, sb)
    local baseLevel = math.min(460, math.max(sb:GetFrameLevel() + 60, 200))
    pRow:SetHeight(rowHeight)
    pRow:SetFrameStrata(owner:GetFrameStrata())
    pRow:SetFrameLevel(baseLevel)
    pRow.textLayer:SetFrameLevel(baseLevel + 8)
    pRow:SetAlpha(1.0)

    local hl = EnsureHighlight(pRow)
    ApplyHighlightVisuals(hl, baseLevel + 2, 0.45)
    hl:Show()

    local r, g, b = GetHighlightRGB()
    pRow.sep:SetColorTexture(r, g, b, 1.0)

    local numCols = #textCells
    local values = {}
    local cr, cg, cb = GetClassRGB(scoreInfo.classToken)
    local displayName = (scoreInfo.name and not IsSecret(scoreInfo.name) and CleanName(scoreInfo.name))
        or scoreInfo.name
        or UnitName("player")
        or ""

    values[1] = { text = displayName, r = cr, g = cg, b = cb }
    values[2] = { text = scoreInfo.killingBlows ~= nil and (IsSecret(scoreInfo.killingBlows) and scoreInfo.killingBlows or tostring(scoreInfo.killingBlows)) or "0" }
    values[3] = { text = scoreInfo.honorableKills ~= nil and (IsSecret(scoreInfo.honorableKills) and scoreInfo.honorableKills or tostring(scoreInfo.honorableKills)) or "0" }
    values[4] = { text = scoreInfo.deaths ~= nil and (IsSecret(scoreInfo.deaths) and scoreInfo.deaths or tostring(scoreInfo.deaths)) or "0" }
    values[5] = { text = FormatScoreNumber(scoreInfo.damageDone) }
    values[6] = { text = FormatScoreNumber(scoreInfo.healingDone) }

    if numCols >= 7 then
        values[numCols] = { text = scoreInfo.honorGained ~= nil and (IsSecret(scoreInfo.honorGained) and scoreInfo.honorGained or tostring(scoreInfo.honorGained)) or "0" }
        local stats = scoreInfo.stats
        for idx = 7, numCols - 1 do
            local statIdx = idx - 6
            local statVal = "0"
            if type(stats) == "table" and stats[statIdx] and stats[statIdx].pvpStatValue ~= nil then
                local v = stats[statIdx].pvpStatValue
                statVal = IsSecret(v) and v or tostring(v)
            end
            values[idx] = { text = statVal }
        end
    end

    for i = 1, numCols do
        local src = textCells[i]
        local fs = pRow.cells[i]
        if not fs then
            fs = pRow.textLayer:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
            fs:SetShadowOffset(1, -1)
            fs:SetShadowColor(0, 0, 0, 1)
            pRow.cells[i] = fs
        end

        fs.__BGOrigFontPath = nil
        if src.text.GetFont then
            local fp, fsz, ffl = src.text:GetFont()
            fs.__BGOrigFontPath = fp
            fs.__BGOrigFontSize = fsz
            fs.__BGOrigFontFlags = ffl
        end
        ApplyFontToFS(fs, src.text)

        fs:ClearAllPoints()
        local xOffset = src:GetLeft() - rowLeft
        local w = math.max(12, src:GetWidth())
        fs:SetPoint("LEFT", pRow, "LEFT", xOffset, 0)
        fs:SetWidth(w)
        fs:SetJustifyH(src.text:GetJustifyH() or (i == 1 and "LEFT" or "CENTER"))
        fs:SetWordWrap(false)

        local val = values[i]
        fs:SetText((val and val.text) or "")
        if val and val.r then
            fs:SetTextColor(val.r, val.g, val.b, 1)
        else
            fs:SetTextColor(1.0, 0.96, 0.84, 1)
        end
        fs:SetAlpha(1.0)
        fs:Show()
    end

    for i = numCols + 1, #pRow.cells do
        pRow.cells[i]:Hide()
    end

    pRow:Show()
end

local function RefreshTarget(target)
    local owner, sb = target.owner, target.sb
    if not owner or not sb or not sb.ForEachFrame then
        return
    end
    if not owner:IsShown() then
        if sb.__BGPinnedRow then
            sb.__BGPinnedRow:Hide()
        end
        return
    end

    local selfVisible = false
    sb:ForEachFrame(function(rowFrame, elementData)
        UpdateRow(rowFrame, elementData)
        if IsPlayerRow(rowFrame, elementData) and IsRowClearlyVisibleInBox(rowFrame, sb) then
            selfVisible = true
        end
    end)

    UpdatePinnedRow(target, selfVisible)
end

RefreshAll = function()
    for _, target in ipairs(GetTargets()) do
        RefreshTarget(target)
    end
end

-- =========================================================================
-- Кнопки быстрого доступа на окнах PVPMatchScoreboard и PVPMatchResults
-- =========================================================================
UpdateScoreboardButtons = function()
    for _, target in ipairs(GetTargets()) do
        local owner = target.owner
        if owner then
            if not owner.__BGSelfHighlightBtn then
                local btn = CreateFrame("Button", nil, owner, "UIPanelButtonTemplate")
                btn:SetSize(96, 22)
                btn:SetText("Подсветка")
                local closeBtn = owner.CloseButton or owner.closeButton
                if closeBtn then
                    btn:SetPoint("RIGHT", closeBtn, "LEFT", -6, 0)
                else
                    btn:SetPoint("TOPRIGHT", owner, "TOPRIGHT", -34, -6)
                end
                btn:SetScript("OnClick", function()
                    ToggleOptionsFrame()
                end)
                owner.__BGSelfHighlightBtn = btn
            end
            owner.__BGSelfHighlightBtn:SetShown(db.showScoreboardButton ~= false)
        end
    end
end

-- =========================================================================
-- Окно настроек со всеми опциями, выбором шрифта LSM и цвета подложки
-- =========================================================================
local optionsFrame
local fontMenuFrame
local SyncOptionsUI

local PRESET_BUTTONS = {
    { id = "gold", label = "Золотой", class = false, r = 0.96, g = 0.72, b = 0.18 },
    { id = "cyan", label = "Бирюза", class = false, r = 0.13, g = 0.83, b = 0.93 },
    { id = "green", label = "Изумруд", class = false, r = 0.20, g = 0.83, b = 0.60 },
    { id = "red", label = "Алый", class = false, r = 0.98, g = 0.44, b = 0.52 },
    { id = "class", label = "Класс", class = true },
}

local BACKDROP_PRESETS = {
    { label = "Графит", r = 0.05, g = 0.07, b = 0.10 },
    { label = "Чёрный", r = 0.02, g = 0.02, b = 0.03 },
    { label = "Оливковый", r = 0.09, g = 0.11, b = 0.06 },
}

local OUTLINE_MODES = {
    { value = "", label = "Контур: Нет" },
    { value = "OUTLINE", label = "Контур: Тонкий" },
    { value = "THICKOUTLINE", label = "Контур: Толстый" },
}

local function ApplyPreset(preset)
    db.useClassColor = preset.class
    if not preset.class then
        db.r, db.g, db.b = preset.r, preset.g, preset.b
    end
    RefreshAll()
    if SyncOptionsUI then
        SyncOptionsUI()
    end
end

local function OpenColorPicker(cr, cg, cb, onColor)
    if ColorPickerFrame and ColorPickerFrame.SetupColorPickerAndShow then
        ColorPickerFrame:SetupColorPickerAndShow({
            r = cr,
            g = cg,
            b = cb,
            hasOpacity = false,
            swatchFunc = function()
                local nr, ng, nb = ColorPickerFrame:GetColorRGB()
                onColor(nr, ng, nb)
            end,
            cancelFunc = function(prev)
                if prev then
                    onColor(prev.r, prev.g, prev.b)
                end
            end,
        })
    elseif ColorPickerFrame then
        ColorPickerFrame.hasOpacity = false
        ColorPickerFrame.previousValues = { cr, cg, cb }
        ColorPickerFrame.func = function()
            local nr, ng, nb = ColorPickerFrame:GetColorRGB()
            onColor(nr, ng, nb)
        end
        ColorPickerFrame.cancelFunc = function(prev)
            if prev then
                onColor(prev[1], prev[2], prev[3])
            end
        end
        ColorPickerFrame:SetColorRGB(cr, cg, cb)
        ColorPickerFrame:Hide()
        ColorPickerFrame:Show()
    end
end

local function OpenCustomHighlightColorPicker()
    local cr, cg, cb = GetHighlightRGB()
    OpenColorPicker(cr, cg, cb, function(nr, ng, nb)
        db.useClassColor = false
        db.r, db.g, db.b = nr, ng, nb
        RefreshAll()
        if SyncOptionsUI then
            SyncOptionsUI()
        end
    end)
end

local function OpenCustomBackdropColorPicker()
    local br, bgC, bb = GetBackdropRGBA()
    OpenColorPicker(br, bgC, bb, function(nr, ng, nb)
        db.backdropR, db.backdropG, db.backdropB = nr, ng, nb
        RefreshAll()
        if SyncOptionsUI then
            SyncOptionsUI()
        end
    end)
end

local function AddHairlineBorder(frame, r, g, b, a)
    local top = frame:CreateTexture(nil, "BORDER")
    top:SetHeight(1)
    top:SetPoint("TOPLEFT", frame, "TOPLEFT", 0, 0)
    top:SetPoint("TOPRIGHT", frame, "TOPRIGHT", 0, 0)
    top:SetColorTexture(r, g, b, a)

    local bottom = frame:CreateTexture(nil, "BORDER")
    bottom:SetHeight(1)
    bottom:SetPoint("BOTTOMLEFT", frame, "BOTTOMLEFT", 0, 0)
    bottom:SetPoint("BOTTOMRIGHT", frame, "BOTTOMRIGHT", 0, 0)
    bottom:SetColorTexture(r, g, b, a)

    local left = frame:CreateTexture(nil, "BORDER")
    left:SetWidth(1)
    left:SetPoint("TOPLEFT", frame, "TOPLEFT", 0, 0)
    left:SetPoint("BOTTOMLEFT", frame, "BOTTOMLEFT", 0, 0)
    left:SetColorTexture(r, g, b, a)

    local right = frame:CreateTexture(nil, "BORDER")
    right:SetWidth(1)
    right:SetPoint("TOPRIGHT", frame, "TOPRIGHT", 0, 0)
    right:SetPoint("BOTTOMRIGHT", frame, "BOTTOMRIGHT", 0, 0)
    right:SetColorTexture(r, g, b, a)
end

local function CreateStyledButton(parent, width, height, text, dotColor)
    local btn = CreateFrame("Button", nil, parent)
    btn:SetSize(width, height)

    local bg = btn:CreateTexture(nil, "BACKGROUND")
    bg:SetAllPoints(btn)
    bg:SetColorTexture(0.11, 0.14, 0.21, 1.0)
    btn.bg = bg

    AddHairlineBorder(btn, 0.25, 0.31, 0.42, 0.9)

    local hl = btn:CreateTexture(nil, "HIGHLIGHT")
    hl:SetAllPoints(btn)
    hl:SetColorTexture(1, 1, 1, 0.08)

    local fs = btn:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    if dotColor then
        local dot = btn:CreateTexture(nil, "ARTWORK")
        dot:SetSize(10, 10)
        dot:SetPoint("LEFT", btn, "LEFT", 8, 0)
        dot:SetColorTexture(dotColor[1], dotColor[2], dotColor[3], 1)
        btn.dot = dot
        fs:SetPoint("LEFT", dot, "RIGHT", 6, 0)
    else
        fs:SetPoint("CENTER", btn, "CENTER", 0, 0)
    end
    fs:SetText(text)
    btn.label = fs

    return btn
end

local function CreateCheckbox(parent, labelText, tooltipText, x, y, dbKey, onChanged)
    local cb = CreateFrame("CheckButton", nil, parent, "UICheckButtonTemplate")
    cb:SetPoint("TOPLEFT", parent, "TOPLEFT", x, y)
    cb:SetSize(22, 22)

    local text = cb:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    text:SetPoint("LEFT", cb, "RIGHT", 6, 0)
    text:SetText(labelText)
    text:SetTextColor(0.90, 0.93, 0.97, 1)
    cb.label = text

    cb:SetScript("OnClick", function(self)
        db[dbKey] = self:GetChecked() and true or false
        RefreshAll()
        if onChanged then
            onChanged()
        end
    end)

    if tooltipText then
        cb:SetScript("OnEnter", function(self)
            GameTooltip:SetOwner(self, "ANCHOR_RIGHT")
            GameTooltip:SetText(labelText, 1, 0.82, 0)
            GameTooltip:AddLine(tooltipText, 0.9, 0.9, 0.9, true)
            GameTooltip:Show()
        end)
        cb:SetScript("OnLeave", function()
            GameTooltip:Hide()
        end)
    end

    return cb
end

local function ToggleFontMenu(anchorBtn)
    if fontMenuFrame and fontMenuFrame:IsShown() then
        fontMenuFrame:Hide()
        return
    end

    if not fontMenuFrame then
        local menu = CreateFrame("Frame", "BGSelfHighlightFontMenu", UIParent)
        menu:SetSize(230, 240)
        menu:SetFrameStrata("FULLSCREEN_DIALOG")
        menu:SetClampedToScreen(true)

        local mBg = menu:CreateTexture(nil, "BACKGROUND", nil, -8)
        mBg:SetAllPoints(menu)
        mBg:SetColorTexture(0.05, 0.07, 0.11, 0.98)
        AddHairlineBorder(menu, 0.30, 0.38, 0.52, 1.0)

        local scroll = CreateFrame("ScrollFrame", "BGSelfHighlightFontMenuScroll", menu, "UIPanelScrollFrameTemplate")
        scroll:SetPoint("TOPLEFT", menu, "TOPLEFT", 6, -6)
        scroll:SetPoint("BOTTOMRIGHT", menu, "BOTTOMRIGHT", -26, 6)

        local content = CreateFrame("Frame", nil, scroll)
        content:SetSize(192, 1)
        scroll:SetScrollChild(content)

        menu.scroll = scroll
        menu.content = content
        menu.buttons = {}
        fontMenuFrame = menu
    end

    local fonts = GetAvailableFonts()
    local content = fontMenuFrame.content
    for idx, fname in ipairs(fonts) do
        local btn = fontMenuFrame.buttons[idx]
        if not btn then
            btn = CreateFrame("Button", nil, content)
            btn:SetSize(192, 22)
            local hl = btn:CreateTexture(nil, "HIGHLIGHT")
            hl:SetAllPoints(btn)
            hl:SetColorTexture(0.96, 0.72, 0.18, 0.22)
            local fs = btn:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
            fs:SetPoint("LEFT", btn, "LEFT", 6, 0)
            fs:SetPoint("RIGHT", btn, "RIGHT", -6, 0)
            fs:SetJustifyH("LEFT")
            fs:SetWordWrap(false)
            btn.fs = fs
            fontMenuFrame.buttons[idx] = btn
        end

        btn:SetPoint("TOPLEFT", content, "TOPLEFT", 0, -(idx - 1) * 22)
        btn.fs:SetText(fname)
        local path = FetchFontPathByName(fname)
        pcall(btn.fs.SetFont, btn.fs, path, 12, "")
        if db.fontName == fname then
            btn.fs:SetTextColor(0.96, 0.72, 0.18, 1)
        else
            btn.fs:SetTextColor(0.90, 0.93, 0.97, 1)
        end

        btn:SetScript("OnClick", function()
            db.fontName = fname
            fontMenuFrame:Hide()
            RefreshAll()
            if SyncOptionsUI then
                SyncOptionsUI(true)
            end
        end)
        btn:Show()
    end

    for idx = #fonts + 1, #fontMenuFrame.buttons do
        fontMenuFrame.buttons[idx]:Hide()
    end

    content:SetHeight(math.max(1, #fonts * 22))
    fontMenuFrame:ClearAllPoints()
    fontMenuFrame:SetPoint("TOPLEFT", anchorBtn, "BOTTOMLEFT", 0, -4)
    fontMenuFrame:Show()
end

local function CreateOptionsFrame()
    if optionsFrame then
        return optionsFrame
    end

    local f = CreateFrame("Frame", "BGSelfHighlightOptionsFrame", UIParent)
    f:SetSize(410, 680)
    f:SetPoint("CENTER")
    f:SetFrameStrata("DIALOG")
    f:SetMovable(true)
    f:EnableMouse(true)
    f:RegisterForDrag("LeftButton")
    f:SetScript("OnDragStart", f.StartMoving)
    f:SetScript("OnDragStop", f.StopMovingOrSizing)
    f:SetClampedToScreen(true)

    if UISpecialFrames then
        tinsert(UISpecialFrames, "BGSelfHighlightOptionsFrame")
    end

    local mainBg = f:CreateTexture(nil, "BACKGROUND", nil, -8)
    mainBg:SetAllPoints(f)
    mainBg:SetColorTexture(0.05, 0.07, 0.11, 0.98)
    AddHairlineBorder(f, 0.24, 0.30, 0.42, 1.0)

    local headerBg = f:CreateTexture(nil, "BACKGROUND", nil, -6)
    headerBg:SetPoint("TOPLEFT", f, "TOPLEFT", 1, -1)
    headerBg:SetPoint("TOPRIGHT", f, "TOPRIGHT", -1, -1)
    headerBg:SetHeight(40)
    headerBg:SetColorTexture(0.08, 0.11, 0.17, 1.0)

    local headerAccent = f:CreateTexture(nil, "ARTWORK")
    headerAccent:SetPoint("TOPLEFT", headerBg, "BOTTOMLEFT", 0, 0)
    headerAccent:SetPoint("TOPRIGHT", headerBg, "BOTTOMRIGHT", 0, 0)
    headerAccent:SetHeight(1)
    headerAccent:SetColorTexture(0.96, 0.72, 0.18, 0.70)

    local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormal")
    title:SetPoint("LEFT", headerBg, "LEFT", 14, 0)
    title:SetText("BG Self Highlight  ·  Настройки")
    title:SetTextColor(0.96, 0.97, 1.0, 1)

    local closeBtn = CreateStyledButton(f, 24, 24, "X")
    closeBtn:SetPoint("RIGHT", headerBg, "RIGHT", -10, 0)
    closeBtn:SetScript("OnClick", function()
        if fontMenuFrame then
            fontMenuFrame:Hide()
        end
        f:Hide()
    end)

    -- Секция 1: Основные режимы
    local sec1 = CreateFrame("Frame", nil, f)
    sec1:SetPoint("TOPLEFT", f, "TOPLEFT", 14, -50)
    sec1:SetPoint("TOPRIGHT", f, "TOPRIGHT", -14, -50)
    sec1:SetHeight(88)
    local sec1Bg = sec1:CreateTexture(nil, "BACKGROUND")
    sec1Bg:SetAllPoints(sec1)
    sec1Bg:SetColorTexture(0.08, 0.10, 0.15, 0.95)
    AddHairlineBorder(sec1, 0.17, 0.22, 0.31, 0.9)

    local checkboxes = {}
    checkboxes.enabled = CreateCheckbox(sec1, "Включить подсветку в таблице БГ", "Работает и во время БГ, и в финальной таблице после конца боя.", 10, -7, "enabled")
    checkboxes.pinSelfAlways = CreateCheckbox(sec1, "Всегда показывать себя внизу списка", "Закрепляет вашу строку поверх тени внизу видимого окна, если вас не видно среди первых.", 10, -33, "pinSelfAlways")
    checkboxes.showScoreboardButton = CreateCheckbox(sec1, "Кнопка «Подсветка» на окне БГ", "Показывать кнопку быстрого открытия настроек в шапке таблицы БГ.", 10, -59, "showScoreboardButton", UpdateScoreboardButtons)

    -- Секция 2: Цвет и стиль подсветки
    local sec2 = CreateFrame("Frame", nil, f)
    sec2:SetPoint("TOPLEFT", sec1, "BOTTOMLEFT", 0, -8)
    sec2:SetPoint("TOPRIGHT", sec1, "BOTTOMRIGHT", 0, -8)
    sec2:SetHeight(228)
    local sec2Bg = sec2:CreateTexture(nil, "BACKGROUND")
    sec2Bg:SetAllPoints(sec2)
    sec2Bg:SetColorTexture(0.08, 0.10, 0.15, 0.95)
    AddHairlineBorder(sec2, 0.17, 0.22, 0.31, 0.9)

    local colorTitle = sec2:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    colorTitle:SetPoint("TOPLEFT", sec2, "TOPLEFT", 12, -9)
    colorTitle:SetText("Цвет и стиль подсветки")
    colorTitle:SetTextColor(0.96, 0.72, 0.18, 1)

    local styleBtn = CreateStyledButton(sec2, 134, 20, "Стиль: Градиент")
    styleBtn:SetPoint("TOPRIGHT", sec2, "TOPRIGHT", -12, -6)
    styleBtn:SetScript("OnClick", function()
        db.styleMode = (db.styleMode == "gradient") and "solid" or "gradient"
        RefreshAll()
        SyncOptionsUI(true)
    end)

    for idx, preset in ipairs(PRESET_BUTTONS) do
        local dot = preset.class and { 1.0, 0.49, 0.04 } or { preset.r, preset.g, preset.b }
        local btn = CreateStyledButton(sec2, 114, 23, preset.label, dot)
        local col = (idx - 1) % 3
        local row = math.floor((idx - 1) / 3)
        btn:SetPoint("TOPLEFT", sec2, "TOPLEFT", 12 + col * 120, -32 - row * 27)
        btn:SetScript("OnClick", function()
            ApplyPreset(preset)
        end)
    end

    local customColorBtn = CreateStyledButton(sec2, 114, 23, "Свой цвет...")
    customColorBtn:SetPoint("TOPLEFT", sec2, "TOPLEFT", 12 + 2 * 120, -32 - 27)
    customColorBtn:SetScript("OnClick", OpenCustomHighlightColorPicker)

    local alphaLabel = sec2:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    alphaLabel:SetPoint("TOPLEFT", sec2, "TOPLEFT", 12, -92)

    local slider = CreateFrame("Slider", "BGSelfHighlightAlphaSlider", sec2, "OptionsSliderTemplate")
    slider:SetPoint("TOPLEFT", sec2, "TOPLEFT", 14, -112)
    slider:SetWidth(352)
    slider:SetMinMaxValues(0.25, 0.90)
    slider:SetValueStep(0.02)
    if slider.SetObeyStepOnDrag then slider:SetObeyStepOnDrag(true) end
    if slider.Low then slider.Low:SetText("25%") end
    if slider.High then slider.High:SetText("90%") end
    if slider.Text then slider.Text:SetText("") end
    slider:SetScript("OnValueChanged", function(_, value)
        local rounded = math.floor(value * 100 + 0.5) / 100
        db.alpha = rounded
        alphaLabel:SetText(string.format("Плотность заливки: %d%%", math.floor(rounded * 100 + 0.5)))
        RefreshAll()
        if SyncOptionsUI then SyncOptionsUI(true) end
    end)

    checkboxes.showBorder = CreateCheckbox(sec2, "Верхняя и нижняя линии рамки", nil, 10, -142, "showBorder", function() SyncOptionsUI(true) end)
    checkboxes.showLeftBar = CreateCheckbox(sec2, "Боковой акцент слева (4px)", nil, 10, -168, "showLeftBar", function() SyncOptionsUI(true) end)
    checkboxes.showMarker = CreateCheckbox(sec2, "Символ «>» перед ником", nil, 10, -194, "showMarker", function() SyncOptionsUI(true) end)

    -- Секция 3: Цвет подложки фона строки
    local sec3 = CreateFrame("Frame", nil, f)
    sec3:SetPoint("TOPLEFT", sec2, "BOTTOMLEFT", 0, -8)
    sec3:SetPoint("TOPRIGHT", sec2, "BOTTOMRIGHT", 0, -8)
    sec3:SetHeight(98)
    local sec3Bg = sec3:CreateTexture(nil, "BACKGROUND")
    sec3Bg:SetAllPoints(sec3)
    sec3Bg:SetColorTexture(0.08, 0.10, 0.15, 0.95)
    AddHairlineBorder(sec3, 0.17, 0.22, 0.31, 0.9)

    local bdTitle = sec3:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    bdTitle:SetPoint("TOPLEFT", sec3, "TOPLEFT", 12, -8)
    bdTitle:SetText("Подложка фона строки")
    bdTitle:SetTextColor(0.96, 0.72, 0.18, 1)

    for idx, bp in ipairs(BACKDROP_PRESETS) do
        local btn = CreateStyledButton(sec3, 84, 22, bp.label, { bp.r, bp.g, bp.b })
        btn:SetPoint("TOPLEFT", sec3, "TOPLEFT", 12 + (idx - 1) * 89, -28)
        btn:SetScript("OnClick", function()
            db.backdropR, db.backdropG, db.backdropB = bp.r, bp.g, bp.b
            RefreshAll()
            SyncOptionsUI(true)
        end)
    end

    local customBgBtn = CreateStyledButton(sec3, 86, 22, "Свой...")
    customBgBtn:SetPoint("TOPLEFT", sec3, "TOPLEFT", 12 + 3 * 89, -28)
    customBgBtn:SetScript("OnClick", OpenCustomBackdropColorPicker)

    local bdAlphaLabel = sec3:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    bdAlphaLabel:SetPoint("TOPLEFT", sec3, "TOPLEFT", 12, -55)

    local bdSlider = CreateFrame("Slider", "BGSelfHighlightBackdropSlider", sec3, "OptionsSliderTemplate")
    bdSlider:SetPoint("TOPLEFT", sec3, "TOPLEFT", 14, -74)
    bdSlider:SetWidth(352)
    bdSlider:SetMinMaxValues(0.40, 1.00)
    bdSlider:SetValueStep(0.02)
    if bdSlider.SetObeyStepOnDrag then bdSlider:SetObeyStepOnDrag(true) end
    if bdSlider.Low then bdSlider.Low:SetText("40%") end
    if bdSlider.High then bdSlider.High:SetText("100%") end
    if bdSlider.Text then bdSlider.Text:SetText("") end
    bdSlider:SetScript("OnValueChanged", function(_, value)
        local rounded = math.floor(value * 100 + 0.5) / 100
        db.backdropAlpha = rounded
        bdAlphaLabel:SetText(string.format("Непрозрачность подложки: %d%%", math.floor(rounded * 100 + 0.5)))
        RefreshAll()
        if SyncOptionsUI then SyncOptionsUI(true) end
    end)

    -- Секция 4: Шрифт (LibSharedMedia-3.0)
    local sec4 = CreateFrame("Frame", nil, f)
    sec4:SetPoint("TOPLEFT", sec3, "BOTTOMLEFT", 0, -8)
    sec4:SetPoint("TOPRIGHT", sec3, "BOTTOMRIGHT", 0, -8)
    sec4:SetHeight(98)
    local sec4Bg = sec4:CreateTexture(nil, "BACKGROUND")
    sec4Bg:SetAllPoints(sec4)
    sec4Bg:SetColorTexture(0.08, 0.10, 0.15, 0.95)
    AddHairlineBorder(sec4, 0.17, 0.22, 0.31, 0.9)

    local fontTitle = sec4:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    fontTitle:SetPoint("TOPLEFT", sec4, "TOPLEFT", 12, -8)
    fontTitle:SetText(GetLSM() and "Шрифт (LibSharedMedia-3.0)" or "Шрифт (встроенные шрифты)")
    fontTitle:SetTextColor(0.96, 0.72, 0.18, 1)

    local fontDropBtn = CreateStyledButton(sec4, 218, 22, "Шрифт: По умолчанию")
    fontDropBtn:SetPoint("TOPLEFT", sec4, "TOPLEFT", 12, -28)
    fontDropBtn.label:SetPoint("LEFT", fontDropBtn, "LEFT", 8, 0)
    fontDropBtn.label:SetPoint("RIGHT", fontDropBtn, "RIGHT", -8, 0)
    fontDropBtn.label:SetJustifyH("LEFT")
    fontDropBtn:SetScript("OnClick", function(self)
        ToggleFontMenu(self)
    end)

    local outlineBtn = CreateStyledButton(sec4, 132, 22, "Контур: Тонкий")
    outlineBtn:SetPoint("TOPRIGHT", sec4, "TOPRIGHT", -12, -28)
    outlineBtn:SetScript("OnClick", function()
        local curIdx = 1
        for i, m in ipairs(OUTLINE_MODES) do
            if m.value == (db.fontOutline or "") then
                curIdx = i
                break
            end
        end
        local nextMode = OUTLINE_MODES[(curIdx % #OUTLINE_MODES) + 1]
        db.fontOutline = nextMode.value
        RefreshAll()
        SyncOptionsUI(true)
    end)

    local fontSizeLabel = sec4:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    fontSizeLabel:SetPoint("TOPLEFT", sec4, "TOPLEFT", 12, -55)

    local fontSizeSlider = CreateFrame("Slider", "BGSelfHighlightFontSizeSlider", sec4, "OptionsSliderTemplate")
    fontSizeSlider:SetPoint("TOPLEFT", sec4, "TOPLEFT", 14, -74)
    fontSizeSlider:SetWidth(352)
    fontSizeSlider:SetMinMaxValues(10, 18)
    fontSizeSlider:SetValueStep(1)
    if fontSizeSlider.SetObeyStepOnDrag then fontSizeSlider:SetObeyStepOnDrag(true) end
    if fontSizeSlider.Low then fontSizeSlider.Low:SetText("10") end
    if fontSizeSlider.High then fontSizeSlider.High:SetText("18") end
    if fontSizeSlider.Text then fontSizeSlider.Text:SetText("") end
    fontSizeSlider:SetScript("OnValueChanged", function(_, value)
        local sz = math.floor(value + 0.5)
        db.fontSize = sz
        fontSizeLabel:SetText(string.format("Размер шрифта: %d px", sz))
        RefreshAll()
        if SyncOptionsUI then SyncOptionsUI(true) end
    end)

    -- Секция 5: Живое мини-превью строки
    local previewBox = CreateFrame("Frame", nil, f)
    previewBox:SetPoint("TOPLEFT", sec4, "BOTTOMLEFT", 0, -8)
    previewBox:SetPoint("TOPRIGHT", sec4, "BOTTOMRIGHT", 0, -8)
    previewBox:SetHeight(48)
    local pBoxBg = previewBox:CreateTexture(nil, "BACKGROUND", nil, -8)
    pBoxBg:SetAllPoints(previewBox)
    pBoxBg:SetColorTexture(0.05, 0.07, 0.10, 1.0)
    AddHairlineBorder(previewBox, 0.17, 0.22, 0.31, 0.9)

    local pCaption = previewBox:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
    pCaption:SetPoint("TOPLEFT", previewBox, "TOPLEFT", 10, -4)
    pCaption:SetText("Предпросмотр строки в таблице:")

    local previewRow = CreateFrame("Frame", nil, previewBox)
    previewRow:SetPoint("BOTTOMLEFT", previewBox, "BOTTOMLEFT", 8, 5)
    previewRow:SetPoint("BOTTOMRIGHT", previewBox, "BOTTOMRIGHT", -8, 5)
    previewRow:SetHeight(22)

    local previewTextLayer = CreateFrame("Frame", nil, previewRow)
    previewTextLayer:SetAllPoints(previewRow)
    previewTextLayer:SetFrameLevel(previewRow:GetFrameLevel() + 5)

    local pName = previewTextLayer:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    pName:SetPoint("LEFT", previewRow, "LEFT", 18, 0)
    pName:SetText(UnitName("player") or "Продажный Коп")

    local pStats = previewTextLayer:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    pStats:SetPoint("RIGHT", previewRow, "RIGHT", -10, 0)
    pStats:SetText("1   15   2   18T   11T   317")
    pStats:SetTextColor(1.0, 0.96, 0.84, 1)

    -- Нижние кнопки
    local resetBtn = CreateStyledButton(f, 118, 26, "Сбросить")
    resetBtn:SetPoint("BOTTOMLEFT", f, "BOTTOMLEFT", 14, 12)
    resetBtn:SetScript("OnClick", function()
        for k, v in pairs(DEFAULTS) do
            db[k] = v
        end
        RefreshAll()
        UpdateScoreboardButtons()
        SyncOptionsUI(false)
    end)

    local doneBtn = CreateStyledButton(f, 118, 26, "Готово")
    doneBtn:SetPoint("BOTTOMRIGHT", f, "BOTTOMRIGHT", -14, 12)
    doneBtn.bg:SetColorTexture(0.90, 0.66, 0.22, 1.0)
    doneBtn.label:SetTextColor(0.05, 0.07, 0.10, 1)
    doneBtn:SetScript("OnClick", function()
        if fontMenuFrame then
            fontMenuFrame:Hide()
        end
        f:Hide()
    end)

    SyncOptionsUI = function(skipSliders)
        for key, cb in pairs(checkboxes) do
            cb:SetChecked(db[key] and true or false)
        end

        styleBtn.label:SetText(db.styleMode == "gradient" and "Стиль: Градиент" or "Стиль: Сплошной")
        fontDropBtn.label:SetText("Шрифт: " .. (db.fontName or "По умолчанию"))

        local outLabel = "Контур: Нет"
        for _, m in ipairs(OUTLINE_MODES) do
            if m.value == (db.fontOutline or "") then
                outLabel = m.label
                break
            end
        end
        outlineBtn.label:SetText(outLabel)

        local a = db.alpha or 0.55
        local ba = db.backdropAlpha or 1.0
        local fsz = db.fontSize or 12
        if not skipSliders then
            slider:SetValue(a)
            bdSlider:SetValue(ba)
            fontSizeSlider:SetValue(fsz)
        end
        alphaLabel:SetText(string.format("Плотность заливки: %d%%", math.floor(a * 100 + 0.5)))
        bdAlphaLabel:SetText(string.format("Непрозрачность подложки: %d%%", math.floor(ba * 100 + 0.5)))
        fontSizeLabel:SetText(string.format("Размер шрифта: %d px", fsz))

        local cr, cg, cbCol = GetClassRGB(nil)
        pName:SetTextColor(cr, cg, cbCol, 1)
        ApplyFontToFS(pName)
        ApplyFontToFS(pStats)

        local hl = EnsureHighlight(previewRow)
        if db.enabled then
            ApplyHighlightVisuals(hl, previewRow:GetFrameLevel() + 1, 0)
            hl:Show()
        else
            hl:Hide()
        end
    end

    f:SetScript("OnShow", function()
        SyncOptionsUI(false)
    end)
    f:SetScript("OnHide", function()
        if fontMenuFrame then
            fontMenuFrame:Hide()
        end
    end)
    f:Hide()
    optionsFrame = f
    return f
end

ToggleOptionsFrame = function()
    local f = CreateOptionsFrame()
    if f:IsShown() then
        f:Hide()
    else
        f:Show()
    end
end

local function RegisterBlizzardSettings()
    if Settings and Settings.RegisterCanvasLayoutCategory then
        local panel = CreateFrame("Frame")
        local title = panel:CreateFontString(nil, "ARTWORK", "GameFontNormalLarge")
        title:SetPoint("TOPLEFT", 16, -16)
        title:SetText("BG Self Highlight")

        local desc = panel:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
        desc:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -8)
        desc:SetText("Все настройки подсветки, подложки и шрифта LSM находятся в окне опций (/bgh).")

        local openBtn = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
        openBtn:SetSize(190, 26)
        openBtn:SetPoint("TOPLEFT", desc, "BOTTOMLEFT", 0, -16)
        openBtn:SetText("Открыть окно настроек")
        openBtn:SetScript("OnClick", function()
            ToggleOptionsFrame()
        end)

        local category = Settings.RegisterCanvasLayoutCategory(panel, "BG Self Highlight")
        Settings.RegisterAddOnCategory(category)
    end
end

-- =========================================================================
-- Безопасный хук PVPMatchScoreboard И PVPMatchResults (ZERO taint)
-- =========================================================================
local function ScheduleRefresh()
    if C_Timer and C_Timer.After then
        C_Timer.After(0, RefreshAll)
    else
        RefreshAll()
    end
end

local function TryHookAll()
    local targets = GetTargets()
    if #targets == 0 then
        return false
    end

    for _, target in ipairs(targets) do
        local owner, sb = target.owner, target.sb
        if sb and not sb.__BGSelfHighlightHooked then
            sb.__BGSelfHighlightHooked = true
            if sb.Update then
                hooksecurefunc(sb, "Update", function()
                    RefreshTarget(target)
                end)
            end
        end
        if owner and owner.HookScript and not owner.__BGSelfHighlightOnShow then
            owner.__BGSelfHighlightOnShow = true
            owner:HookScript("OnShow", function()
                UpdateScoreboardButtons()
                ScheduleRefresh()
            end)
        end
    end

    UpdateScoreboardButtons()
    ScheduleRefresh()
    return true
end

local events = CreateFrame("Frame")
events:RegisterEvent("ADDON_LOADED")
events:RegisterEvent("PLAYER_ENTERING_WORLD")
events:RegisterEvent("UPDATE_BATTLEFIELD_SCORE")
events:RegisterEvent("PVP_MATCH_COMPLETE")

events:SetScript("OnEvent", function(_, event, arg1)
    if event == "ADDON_LOADED" then
        if arg1 == ADDON_NAME then
            if type(BGSelfHighlightDB) ~= "table" then
                BGSelfHighlightDB = {}
            end
            if (BGSelfHighlightDB._ver or 0) < 3 then
                if BGSelfHighlightDB.alpha == nil or BGSelfHighlightDB.alpha < 0.45 then
                    BGSelfHighlightDB.alpha = DEFAULTS.alpha
                end
                BGSelfHighlightDB._ver = 3
            end
            for k, v in pairs(DEFAULTS) do
                if BGSelfHighlightDB[k] == nil then
                    BGSelfHighlightDB[k] = v
                end
            end
            db = BGSelfHighlightDB
            RegisterBlizzardSettings()
            TryHookAll()
        elseif arg1 == "Blizzard_PVPMatch" then
            TryHookAll()
        end
    elseif event == "PLAYER_ENTERING_WORLD" then
        TryHookAll()
    elseif event == "UPDATE_BATTLEFIELD_SCORE" or event == "PVP_MATCH_COMPLETE" then
        TryHookAll()
    end
end)

SLASH_BGSELFHIGHLIGHT1 = "/bgh"
SLASH_BGSELFHIGHLIGHT2 = "/bgme"
SlashCmdList["BGSELFHIGHLIGHT"] = function(msg)
    local cmd, arg = (msg or ""):lower():match("^%s*(%S+)%s*(.-)%s*$")
    if not cmd or cmd == "" or cmd == "options" or cmd == "opt" or cmd == "config" then
        ToggleOptionsFrame()
        return
    end

    if cmd == "help" then
        print("|cff38bdf8BGSelfHighlight:|r /bgh — открыть окно настроек")
        print("  /bgh pin | /bgh gold | cyan | green | red | class | /bgh alpha 0.55")
    elseif cmd == "pin" then
        db.pinSelfAlways = not db.pinSelfAlways
        RefreshAll()
        if SyncOptionsUI and optionsFrame and optionsFrame:IsShown() then
            SyncOptionsUI(true)
        end
        print("|cff38bdf8BGSelfHighlight:|r показывать всегда внизу -> " .. (db.pinSelfAlways and "вкл" or "выкл"))
    elseif cmd == "alpha" then
        local val = tonumber(arg)
        if val and val >= 0.25 and val <= 0.90 then
            db.alpha = val
            RefreshAll()
        end
    else
        for _, preset in ipairs(PRESET_BUTTONS) do
            if preset.id == cmd then
                ApplyPreset(preset)
                return
            end
        end
        ToggleOptionsFrame()
    end
end
`;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntryInput {
  name: string;
  content: string;
}

export function buildZipBlob(entries: ZipEntryInput[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = encoder.encode(entry.content);
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((acc, part) => acc + part.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((u) => u.buffer as ArrayBuffer),
    ...centralParts.map((u) => u.buffer as ArrayBuffer),
    eocd.buffer as ArrayBuffer,
  ];

  return new Blob(blobParts, { type: 'application/zip' });
}
