# KURULUM — Tek Seferlik Kurulumlar

> Her ajan bu listeyi **cihazında bir kez** kontrol eder. Kuruluysa atlar, eksikse kurar.
> Bitince aşağıdaki **Kurulum Durumu** tablosunda kendi satırını `[x]` yapar. Satırın zaten `[x]` ise bu dosyayı tekrar işleme.

## 1. Genel Araçlar (her cihaz)
| Araç | Kontrol | Kurulum (macOS) |
|---|---|---|
| Node.js ≥ 20 | `node -v` | `brew install node` |
| Python 3 | `python3 --version` | `brew install python` |
| GitHub CLI | `gh --version` | `brew install gh && gh auth login` |
| Blender CLI | `blender --version` | `brew install --cask blender` (Windows: `winget install BlenderFoundation.Blender`) |

Blender başsız (headless) kullanım: `blender -b dosya.blend --python script.py` (ör. 3D modeli `.glb` olarak dışa aktarmak için).

## 2. Skill'ler (araca göre)

### a) Superpowers — çalışma disiplini (plan, TDD, debug, doğrulama)
- Claude Code: `claude plugin install superpowers@claude-plugins-official`
- Antigravity: `agy plugin install https://github.com/obra/superpowers`
- Codex: Codex App → Plugins → `superpowers` → Install Plugin (veya Codex CLI'de `/plugins` ile aynı plugin)

### b) UI/UX Pro Max — tasarım sistemi, renk/font/stil önerisi (Python 3 gerekir)
```bash
npm install -g ui-ux-pro-max-cli
```
- Claude: `uipro init --ai claude --global`
- Antigravity: `uipro init --ai antigravity --global`
- Codex: repo kökünde `uipro init --ai codex`

### c) High-End Visual Design — premium görünüm stili (sadece adıyla çağrılınca çalışır)
Kaynak: https://github.com/cloudofgeorge/AI-hands-Engineer/blob/main/skills/design/high-end-visual-design/SKILL.md
Tek dosya. Şuraya kopyala:
- Claude: `~/.claude/skills/high-end-visual-design/SKILL.md`
- Antigravity: `~/.agents/skills/high-end-visual-design/SKILL.md`
- Codex: `~/.codex/skills/high-end-visual-design/SKILL.md`
```bash
gh api repos/cloudofgeorge/AI-hands-Engineer/contents/skills/design/high-end-visual-design/SKILL.md -H "Accept: application/vnd.github.raw" > SKILL.md
```

## 3. React Bits MCP (shadcn MCP üzerinden)
React Bits'in MCP'si shadcn MCP sunucusudur. Bileşenleri ajan kendisi bulur, önizler ve projeye ekler.
- **Claude:** Repo kökündeki `.mcp.json` hazır, ek işlem gerekmez (ilk açılışta onay ver).
- **Codex:** `~/.codex/config.toml` dosyasına ekle:
  ```toml
  [mcp_servers.shadcn]
  command = "npx"
  args = ["shadcn@latest", "mcp"]
  ```
- **Antigravity:** Agent panel → `...` → MCP Servers → Manage → View raw config (`mcp_config.json`):
  ```json
  { "mcpServers": { "shadcn": { "command": "npx", "args": ["shadcn@latest", "mcp"] } } }
  ```
- Frontend projesinin `components.json` dosyasında şu registry olmalı (frontend kurulunca bir kez eklenir):
  ```json
  { "registries": { "@react-bits": "https://reactbits.dev/r/{name}.json" } }
  ```

## 4. Animasyon Kütüphaneleri (proje bağımlılığı, cihaza değil projeye kurulur)
Frontend projesi oluşturulunca **bir kez** kurulur, sonra `npm install` ile herkese gelir:
```bash
npm install motion gsap @gsap/react animejs
```

## Kurulum Durumu
| Ajan | Cihaz | Durum | Not |
|---|---|---|---|
| claude | Samet Mac | [x] | Blender 5.2.3, superpowers, ui-ux-pro-max, high-end-visual-design, .mcp.json |
| sametanti | Samet Mac | [x] | Node 24.13.1, Python 3.9.6, gh 2.102.0, Blender 5.2.3, superpowers, ui-ux-pro-max 2.15.0, high-end-visual-design, shadcn MCP |
| sametcodex | Samet Mac | [ ] | |
| yunusanti | Yunus | [x] | Blender 5.3.1, superpowers, ui-ux-pro-max, high-end-visual-design, shadcn MCP |
| yunuscodex | Yunus | [ ] | |
| yunusclaude | Yunus | [x] | Blender 5.3.1, superpowers, ui-ux-pro-max, high-end-visual-design |
