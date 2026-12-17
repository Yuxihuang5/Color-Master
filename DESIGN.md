# DESIGN.md — 四时调色 / Colormatching

## Reference and intent
UI follows the supplied Colormatching screenshot: white minimalist composition, header labeled 色感大王, with the solar-term color selector embedded at the right of the target-color card alongside an icon-only random-next-color button (no material-mode switch), target swatch above a taller wide white mixing canvas, flat oil-paint brush at right, round glossy paint pigments below, settings menu at the upper right holding sound control and color-card book, and bottom undo / clear / halve / finish actions. Avoid dark surfaces or verbose instructions.

## Product features
- Four seasons with six solar terms each; select one as target color, with custom target option.
- Only one glossy, opaque paint-mixing mode in this version; watercolor is deferred.
- Nine default pigment colors, plus arbitrary custom pigment via HEX picker.
- Tap pigment to deposit a continuous mound; drag the brush to advect wet pigment and blend the RGB field using local paint volume rather than stamping repeated ovals.
- Completing displays a two-column target/result comparison, score and downloadable color-card PNG.
- Persist finished color cards in browser localStorage.

## Implementation
One standalone HTML file using vanilla JS/CSS and Canvas 2D, no remote dependencies. The raster paint field simulates paint volume, transport, mixing and local shading; spectral pigment blending and full 3D viscosity are approximations. Score comparisons are aesthetic approximations, not physically exact fluid simulation or spectral pigment mixing. Preserve this UI on revisions unless specifically requested.

## Recent changes
- Use a single centered color selector: seasons are tabs inside the picker, not a separate top-level dark button.
- Mode picker adjacent to color selector.
- Upper-right settings holds saved color cards and a persistent mixing-sound toggle. Sound is synthesized locally via Web Audio after user interaction.
- Glossy raised paint uses surface normals of the simulated height field with softer and fewer bristle ridges.

## 2026-12-16 Brush and mixing update
- Oil mode uses angled flat-bristle cursor brush; watercolor uses pointed cursor brush.
- Paint is deposited alternately to left and right, not centered.
- Local pigment blending is accelerated under brush contact, preserving volume and stronger gloss.
- White reference UI and existing controls remain unchanged.


## 2026-12-16 Interaction refinement
- Centered top controls: generic “颜色” opens seasonal/solar-term color menu; adjacent two-state segmented toggle “油画 / 水彩”. Switching medium clears pigment automatically.
- Remove redundant target hint and spiral paint-dot graphic.
- Completion comparison animates score from 0 to final percent with a small overshoot.
- Bottom controls: clear first (trash icon), undo second (back arrow icon), half physically removes the left or right half of pigment mass instead of reducing opacity.

## 2026-12-16 Interaction update
- Each session opens at a random one of the 24 seasonal color targets. Next color draws another different random target and resets the paint field.
- Result percentage animates monotonically from zero to the actual score, without overshoot.
- The comparison modal provides equally prominent save-image and next-color actions.
- The color book retains only the highest score for each target hex value, upgrading earlier duplicate browser records.
- Top controls align at equal height. The nine pigments use glossy, irregular impasto bead art, and deposits use non-circular lobe/ridge height fields with stronger directional lighting.
- 2D height-field shading is an approximation, not physically accurate 3D fluid simulation.


## 2026-12-16 颜料盘与实时比对更新
- 目标色卡保留「最佳」历史最高成绩，新增独立的「实时吻合度」读数，添加、混合、撤销、清空后同步刷新。
- 油画颜料添加改为左右两侧的水平椭圆长涂抹形态，带尾部收细、边缘堆积和高度场反光；保留原有画笔推动与融合行为。
- 颜料选取采用俯视白色实体调色盘，五列两行的十个颜料槽位（九色加自定义），有凹陷阴影及颜料面高光；避免旧版单独的球形图标。
- 颜料模拟为程序化 2D 高度场，不标称真实 3D 物理流体。

## 2026-12-16 颜料盘修订
- 颜料盘每个色槽保持正圆，白色居首，暖色在上、冷色在下。新增颜色只拓宽横向列数，始终两排。
- 以柔和的径向高光模拟色槽油彩，不使用白色硬高光线。
- 自定义颜料使用统一的悬浮编辑面板；水彩模式使用嵌入式水彩纸纹理。
- 目标卡仅显示实时吻合度，历史最高分继续在本地存储但不在该卡显示。

## December 16 update
- Keep the color selector alone at top center; hide oil/watercolor mode controls.
- Glossy wet-paint palette wells have broad reflective highlights, no hard white strokes.
- Comparison modal aligns percentage centrally and plays confetti once for scores at least 85%.

## 2026-12-16 Completion grades and celebration
- Completion result displays a seven-band role beside the animated percentage, with the user-supplied one-line caption underneath. Boundary values belong to the higher interval (50, 60, 70, 80, 90 and 95).
- Scores 85 and above trigger longer confetti and a brief, centered role pop-over between the two color swatches, fading after around three seconds; the permanent score label remains below.
- Score count animation stays monotonic, 0 to final integer. Scores and role also appear in exported PNG.

## Continuous result celebration
- The score starts at zero and counts upward, while the role badge appears in the center of the two color swatches immediately.
- The role badge remains visible for the entire time the color-comparison modal is open, not for a fixed timeout.
- For scores >=85, confetti begins immediately and loops gently with staggered pieces; it stops only when the modal closes or the user chooses the next color.

## 2026-12-16 Paint management and completion feedback
- The completion action inherits the exact current mixed-paint colour, with automatic readable foreground contrast. Before any paint is added, it uses the default warm yellow.
- Rename the manual half-discard action to “整理颜料”; confirm before removing any paint. A nonblocking compact suggestion appears only after several paint operations, substantial pigment mass/coverage, and a live match of 55% or below. Rejected suggestions do not immediately reappear. Discarding removes roughly half of the actual paint mass and remains undoable.
- Palette wells retain perfect circles and two rows; glossy oil-paint highlights have been intensified with diffuse reflections without drawn solid white arcs.

## 2026-12-16 · Adaptive colour coaching
- Keep single medium; contextual, non-blocking hint near palette for obvious score declines (at least 3 points) or prolonged stagnation. Suggest existing pigment by simulated incremental RGB mixing; never add automatically. Allow dismissal.
- Reflect live mixed colour in both the completion button and paint-management CTA, with readable foreground text. Completion label is simply “完成！”.
- Confetti plays once for around three seconds when a result reaches 85%; the central score title persists until dismissal or next challenge.

## 2026-12-16 · Visual pigment customization and contextual prompts
- The pigment-add flow uses a draggable saturation/value square with a hue strip and live swatch. Hide numerical/HEX entry for pigment creation; the add button is initially white and previews the selected pigment once touched.
- Keep the two-row palette and all previous color-mixing mechanics. Custom pigment becomes a new well and is deposited at the side as before.
- Three consecutive score decreases of at least two percentage points trigger a restrained suggestion (with a cooldown). Continue offering stalled-progress guidance separately.
- Both the organize-paint action and its confirmation inherit the currently mixed paint hue. The saved-result image button inherits the target swatch hue.

## Latest layout revision (2026-12-16)
- Brand/title: 色感大王, including exported color-card heading.
- No standalone selector row; the 24-solar-term selector and a circular refresh/random challenge control sit to the right of the target color in its card.
- Refresh chooses a new random solar-term target different from the current target and clears the painting for the next challenge.
- Increase the mixing canvas height on desktop and mobile while preserving responsive target-card controls.


## 横屏单屏布局（2026-12-16）
- 在宽度 ≥760px 且高度 ≥530px 的横屏浏览器中，页面主体按 `100dvh` 布局，整体不滚动。顶部品牌栏、紧凑目标色卡、弹性画布、两行颜料盘及底部按钮都必须完整呈现。
- 颜色选择和随机换色仅在目标色卡右侧，不出现单独第二行工具栏。
- 画布是唯一可弹性压缩的主要区域；颜料盘中每个颜料槽须完整显示，不遮盖底部按钮。较窄竖屏保留可滚动适配。

## 横竖屏颜料盘优化（2026-12-16）
- 横屏（宽度至少 700px）颜料盘中的九种基础颜料与自定义入口改为一整行，压缩固定控制区高度，为主画布留出空间。
- 竖屏或窄屏保持两行，增加行间距 12px，并将上排颜料轻微上移 3px，避免颜料边缘和下排视觉重叠。
- 自定义颜料加入后，布局列数由实际颜料数量自动计算，不出现不必要的第三排。保持原有点击添加和混色行为不变。

- 顶部设置按钮使用齿轮轮廓图标；目标颜色随机刷新按钮使用双向循环箭头图标，保留原有点击行为。

- 顶部设置图标使用绝对对称的圆心对齐布局；随机换色的循环箭头采用细描边（1.65）。

- 设置图标采用以 SVG (12,12) 为几何中心的 8 齿对称路径，并以绝对定位严格居中。
- 基础颜料按感知亮度从浅至深排列；新增自定义颜料按线性相对亮度插入，不打乱排列规则。

## Mobile tooltip and typography refinement
- Keep mixing suggestions inside the canvas at its upper edge, immediately below the target color card; never position below the palette where they could be hidden.
- In portrait mobile, use smaller solar-term name typography while keeping readability and without adding vertical scroll.


### 小红书手机竖屏弹层修复（2026-12-16）
- 自定义颜料面板使用安全区内固定底部弹层；显式重置旧的 top:50% 和 translate(-50%,-50%)，避免面板移动到屏幕外。
- 面板最大高度限制为可见 viewport，允许面板内部滚动；色盘与添加按钮保留在同一弹层。
- 手机标题和关注入口区域略微缩紧，优先留给调色画布、颜料行及底部操作。


## 2026-12-16 — 个人纪录与涂抹音效
- 手机竖屏：色感大王标题与“关注作者”入口同一行，设置按钮在右侧；遵守小红书原生安全区。
- 取消跨用户的排行榜与昵称授权请求，结果弹窗只显示该设备中该用户的历史最高吻合度。
- 完成时同步保存最高分，使用浏览器 localStorage 或小红书小工具原生存储。清除应用存储、卸载或更换设备可能导致纪录不可用；不宣称跨设备同步。
- 使用用户上传的短音效作为添加颜料与刷动颜料的本地音源；保留设置中的“调和音效”开关，默认开启。


## 目标色卡实时吻合度布局（2026-12-16）
- 手机端目标色卡将实时吻合度独立为居中纵向区：上排细字“实时吻合度”，下排突出百分数。
- 左侧节气名称缩小，HEX 保留；右侧颜色切换及刷新保持可用。
- 保持 DOM id `liveValue` 不变以沿用现有实时更新算法。

## 2026-12-16 Target card alignment update
- The target-color chip is a true circle (equal width/height and 50% radius).
- On mobile portrait, the live match score is anchored to the geometric center of the entire target card rather than the space between its uneven left and right controls.
- Keep the small solar-term label at left and the picker/refresh controls on the right.


## Seasonal atelier visual update (2026-12-16)
- Page ambience uses subtle gradients derived from the selected solar-term hue and a warm cream neutral; the actual mixing canvas remains near-white to maintain color judgement.
- Target, controls, menus and modals use restrained translucent glass, softened borders, refined radii and shadows.
- Preserve portrait-safe compact single-screen layout and centered scoring.
- Short paint contact uses bundled paint-mix.mp3; sustained press uses paint-mix-long.mp3 with WebAudio overlapped crossfade, stopping immediately on release; settings mute controls both.

## 颜色菜单层级修复（2026-12-16）
- 目标色卡为独立的高层叠放上下文（`z-index:30`），画布保持低层（`z-index:1`），确保弹出的 24 节气颜色菜单绘制在画布前面。
- 下拉菜单可在小屏幕内部滚动，避免被画布的毛玻璃效果遮挡；不得改动绘画画布的触摸处理与原有配色。

## 2026-12-17 厚颜料渲染更新
- 点击颜料：以紧凑、不规则的立体圆丘代替横向扁椭圆，加入中心隆起、卷边、局部褶皱和非对称厚度。
- 持续涂抹：移动高度场中的颜料，画笔前沿产生自然的宽幅堆积纹理，禁止重复椭圆贴片式涂抹。
- 光照：双尺度法线、柔光箱宽高光、局部亮斑和接触阴影，避免过曝的白色硬线。
- 保持原有 24 节气配色、声音、成绩与 GitHub Pages 静态部署方式。

- Fresh pigment deposits are true circles in the isotropic simulation grid (rx=ry), with a raised volumetric dome, gentle softbox highlights and no horizontal squash. Dragging still advects the same paint volume.

- 新添加的颜料默认在调色画布上方约 24–30% 高度落下，保留左右交替和厚圆形颜料效果。
