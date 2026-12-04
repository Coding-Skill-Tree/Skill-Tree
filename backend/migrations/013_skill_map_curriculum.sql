-- B-01 formal curriculum baseline from the supplied V2.1 track/unit/node plan.
-- Position uses a unit-local zig-zag lane (x: 0, 1, 0, -1, ...) and
-- a track-wide zero-based vertical order (y); sort_order preserves the exact plan.

ALTER TABLE skill_categories
  DROP CONSTRAINT IF EXISTS skill_categories_sort_order_key;
CREATE UNIQUE INDEX skill_categories_active_sort_order_unique
  ON skill_categories(sort_order) WHERE active = true;

ALTER TABLE skill_categories
  ADD COLUMN description TEXT NOT NULL DEFAULT '',
  ADD COLUMN goal TEXT NOT NULL DEFAULT '',
  ADD COLUMN intro TEXT NOT NULL DEFAULT '',
  ADD COLUMN intro_objectives JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE skill_categories
  ADD CONSTRAINT skill_categories_intro_objectives_array
  CHECK (jsonb_typeof(intro_objectives) = 'array');

CREATE TABLE skill_units (
  category_id VARCHAR(64) NOT NULL REFERENCES skill_categories(id) ON DELETE RESTRICT,
  id VARCHAR(16) NOT NULL,
  title VARCHAR(120) NOT NULL,
  sort_order INTEGER NOT NULL,
  PRIMARY KEY (category_id, id),
  UNIQUE (category_id, sort_order)
);

ALTER TABLE skills
  ADD COLUMN unit_id VARCHAR(16),
  ADD COLUMN node_type VARCHAR(24) NOT NULL DEFAULT 'lesson',
  ADD COLUMN topic TEXT NOT NULL DEFAULT '';
ALTER TABLE skills
  ADD CONSTRAINT skills_category_unit_fk
  FOREIGN KEY (category_id, unit_id) REFERENCES skill_units(category_id, id) ON DELETE RESTRICT,
  ADD CONSTRAINT skills_node_type_check
  CHECK (node_type IN ('lesson', 'unit-challenge', 'final-challenge'));
CREATE INDEX skills_unit_active_order_idx
  ON skills(category_id, unit_id, active, sort_order);

-- Retain historical attempts, completions, and demo rows; switch the active
-- catalog to the versioned B curriculum.
UPDATE skills SET active = false, updated_at = now() WHERE active = true;
UPDATE skill_categories SET active = false WHERE active = true;

INSERT INTO skill_categories
  (id, name, sort_order, description, goal, intro, intro_objectives, active)
VALUES
  ('html', 'HTML', 1, '網頁結構與基礎', '能夠獨立撰寫具有正確結構、語意及表單功能的網頁。', '認識 HTML、CSS、JavaScript 的差異，以及瀏覽器的基本角色。', '["認識 HTML 的基本用途。","區分 HTML、CSS、JavaScript 的角色。","了解瀏覽器的基本功能。"]'::jsonb, true),
  ('css', 'CSS', 2, '樣式設計與排版', '能夠將 HTML 結構轉換為美觀、易用且符合響應式需求的網頁。', '認識 CSS 樣式規則、屬性和值，以及 CSS 的引入方式。', '["了解 CSS 的用途。","區分屬性與屬性值。","認識 CSS 的引入方式。"]'::jsonb, true),
  ('javascript', 'JavaScript', 3, '互動功能與程式邏輯', '建立程式思維，具備資料處理、網頁互動及 API 串接能力。', '了解 JavaScript 在網頁中的角色、script 標籤與基本執行方式。', '["認識 JavaScript 的用途。","了解 script 的基本使用。","使用 console.log 查看輸出。"]'::jsonb, true),
  ('react', 'React', 4, '元件化前端開發', '具備獨立開發 React 小型應用程式的能力。', '認識 React、SPA、npm、Vite 與基本專案結構。', '["了解 React 與 SPA 的概念。","認識 npm 與 Vite 的用途。","辨識基本專案結構。"]'::jsonb, true),
  ('git', 'Git', 5, '版本控制與團隊協作', '具備獨立管理專案版本、處理分支及參與團隊開發的能力。', '認識版本控制、儲存庫以及 Git 與 GitHub 的差異。', '["了解版本控制的用途。","認識 Repository。","區分 Git 與 GitHub。"]'::jsonb, true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, sort_order = EXCLUDED.sort_order,
  description = EXCLUDED.description, goal = EXCLUDED.goal,
  intro = EXCLUDED.intro, intro_objectives = EXCLUDED.intro_objectives, active = true;

INSERT INTO skill_units(category_id, id, title, sort_order) VALUES
  ('html', '01', '認識 HTML', 1),
  ('html', '02', '豐富網頁內容', 2),
  ('html', '03', '網頁結構與語意', 3),
  ('html', '04', '表單與綜合應用', 4),
  ('css', '01', 'CSS 基礎語法', 1),
  ('css', '02', '視覺樣式設計', 2),
  ('css', '03', '盒模型與定位', 3),
  ('css', '04', 'Flexbox 排版', 4),
  ('css', '05', 'CSS Grid 排版', 5),
  ('css', '06', '響應式與互動設計', 6),
  ('javascript', '01', 'JavaScript 基礎語法', 1),
  ('javascript', '02', '條件判斷與迴圈', 2),
  ('javascript', '03', '函式與程式組織', 3),
  ('javascript', '04', '陣列、物件與資料處理', 4),
  ('javascript', '05', 'DOM 與網頁互動', 5),
  ('javascript', '06', '非同步與資料串接', 6),
  ('react', '01', 'React 與元件基礎', 1),
  ('react', '02', '動態渲染與狀態', 2),
  ('react', '03', '表單與元件資料管理', 3),
  ('react', '04', '副作用與 API', 4),
  ('react', '05', '頁面路由與共用狀態', 5),
  ('react', '06', 'React 專案整合', 6),
  ('git', '01', '版本控制基礎', 1),
  ('git', '02', '版本管理與錯誤修正', 2),
  ('git', '03', '分支管理與合併', 3),
  ('git', '04', 'GitHub 與團隊協作', 4)
ON CONFLICT (category_id, id) DO UPDATE SET
  title = EXCLUDED.title, sort_order = EXCLUDED.sort_order;

INSERT INTO skills
  (id, category_id, unit_id, title, description, learning_items,
   position_x, position_y, catalog_version, sort_order, node_type, topic, active)
VALUES
  ('H01', 'html', '01', '認識網頁與 HTML', 'HTML、CSS、JS 的差異、瀏覽器', '["HTML、CSS、JS 的差異、瀏覽器"]'::jsonb, 0, 0, 2, 1, 'lesson', 'HTML、CSS、JS 的差異、瀏覽器', true),
  ('H02', 'html', '01', 'HTML 文件結構', 'DOCTYPE、html、head、body、title', '["DOCTYPE、html、head、body、title"]'::jsonb, 1, 1, 2, 2, 'lesson', 'DOCTYPE、html、head、body、title', true),
  ('H03', 'html', '01', '元素與屬性', 'Tag、Element、Attribute、巢狀結構、註解', '["Tag、Element、Attribute、巢狀結構、註解"]'::jsonb, 0, 2, 2, 3, 'lesson', 'Tag、Element、Attribute、巢狀結構、註解', true),
  ('H04', 'html', '01', '標題與文字段落', 'h1～h6、p、br、strong、em', '["h1～h6、p、br、strong、em"]'::jsonb, -1, 3, 2, 4, 'lesson', 'h1～h6、p、br、strong、em', true),
  ('H05', 'html', '01', '基礎挑戰', '文件結構、標籤配對、錯誤修正', '["文件結構、標籤配對、錯誤修正"]'::jsonb, 0, 4, 2, 5, 'unit-challenge', '文件結構、標籤配對、錯誤修正', true),
  ('H06', 'html', '02', '清單與項目', 'ul、ol、li、巢狀清單', '["ul、ol、li、巢狀清單"]'::jsonb, 0, 5, 2, 6, 'lesson', 'ul、ol、li、巢狀清單', true),
  ('H07', 'html', '02', '超連結', 'a、href、target、錨點連結', '["a、href、target、錨點連結"]'::jsonb, 1, 6, 2, 7, 'lesson', 'a、href、target、錨點連結', true),
  ('H08', 'html', '02', '檔案與資源路徑', '相對路徑、絕對路徑、資料夾結構', '["相對路徑、絕對路徑、資料夾結構"]'::jsonb, 0, 7, 2, 8, 'lesson', '相對路徑、絕對路徑、資料夾結構', true),
  ('H09', 'html', '02', '圖片與媒體', 'img、src、alt、audio、video', '["img、src、alt、audio、video"]'::jsonb, -1, 8, 2, 9, 'lesson', 'img、src、alt、audio、video', true),
  ('H10', 'html', '02', '內容挑戰', '建立圖文並茂的文章頁面', '["建立圖文並茂的文章頁面"]'::jsonb, 0, 9, 2, 10, 'unit-challenge', '建立圖文並茂的文章頁面', true),
  ('H11', 'html', '03', '區塊與行內容器', 'div、span、一般容器的使用', '["div、span、一般容器的使用"]'::jsonb, 0, 10, 2, 11, 'lesson', 'div、span、一般容器的使用', true),
  ('H12', 'html', '03', '語意化標籤', 'header、nav、main、footer、article、section', '["header、nav、main、footer、article、section"]'::jsonb, 1, 11, 2, 12, 'lesson', 'header、nav、main、footer、article、section', true),
  ('H13', 'html', '03', '表格結構', 'table、thead、tbody、tr、th、td', '["table、thead、tbody、tr、th、td"]'::jsonb, 0, 12, 2, 13, 'lesson', 'table、thead、tbody、tr、th、td', true),
  ('H14', 'html', '03', '網頁無障礙基礎', '標題層級、語意標籤、alt、caption、scope', '["標題層級、語意標籤、alt、caption、scope"]'::jsonb, -1, 13, 2, 14, 'lesson', '標題層級、語意標籤、alt、caption、scope', true),
  ('H15', 'html', '03', '結構挑戰', '建立具有正確語意的網頁', '["建立具有正確語意的網頁"]'::jsonb, 0, 14, 2, 15, 'unit-challenge', '建立具有正確語意的網頁', true),
  ('H16', 'html', '04', '認識表單', 'form、action、method、name', '["form、action、method、name"]'::jsonb, 0, 15, 2, 16, 'lesson', 'form、action、method、name', true),
  ('H17', 'html', '04', '輸入欄位', 'input、text、email、password、number', '["input、text、email、password、number"]'::jsonb, 1, 16, 2, 17, 'lesson', 'input、text、email、password、number', true),
  ('H18', 'html', '04', '表單控制元件', 'label、radio、checkbox、select、textarea、button', '["label、radio、checkbox、select、textarea、button"]'::jsonb, 0, 17, 2, 18, 'lesson', 'label、radio、checkbox、select、textarea、button', true),
  ('H19', 'html', '04', '表單驗證', 'required、minlength、maxlength、pattern', '["required、minlength、maxlength、pattern"]'::jsonb, -1, 18, 2, 19, 'lesson', 'required、minlength、maxlength、pattern', true),
  ('H20', 'html', '04', 'HTML 最終挑戰', '建立完整個人介紹與聯絡表單頁面', '["建立完整個人介紹與聯絡表單頁面"]'::jsonb, 0, 19, 2, 20, 'final-challenge', '建立完整個人介紹與聯絡表單頁面', true),
  ('C01', 'css', '01', '認識 CSS', 'Property、Value、Declaration、CSS 引入方式', '["Property、Value、Declaration、CSS 引入方式"]'::jsonb, 0, 0, 2, 1, 'lesson', 'Property、Value、Declaration、CSS 引入方式', true),
  ('C02', 'css', '01', '基礎選擇器', '元素選擇器、class、id、通用選擇器', '["元素選擇器、class、id、通用選擇器"]'::jsonb, 1, 1, 2, 2, 'lesson', '元素選擇器、class、id、通用選擇器', true),
  ('C03', 'css', '01', '組合與進階選擇器', '後代、子元素、相鄰選擇器、偽類、偽元素', '["後代、子元素、相鄰選擇器、偽類、偽元素"]'::jsonb, 0, 2, 2, 3, 'lesson', '後代、子元素、相鄰選擇器、偽類、偽元素', true),
  ('C04', 'css', '01', '樣式優先權', 'Cascade、Specificity、Inheritance', '["Cascade、Specificity、Inheritance"]'::jsonb, -1, 3, 2, 4, 'lesson', 'Cascade、Specificity、Inheritance', true),
  ('C05', 'css', '01', '語法挑戰', '選擇器與樣式優先權判斷', '["選擇器與樣式優先權判斷"]'::jsonb, 0, 4, 2, 5, 'unit-challenge', '選擇器與樣式優先權判斷', true),
  ('C06', 'css', '02', '色彩與背景', 'color、background、HEX、RGB、opacity', '["color、background、HEX、RGB、opacity"]'::jsonb, 0, 5, 2, 6, 'lesson', 'color、background、HEX、RGB、opacity', true),
  ('C07', 'css', '02', '文字與字型', 'font-size、font-family、font-weight、line-height、text-align', '["font-size、font-family、font-weight、line-height、text-align"]'::jsonb, 1, 6, 2, 7, 'lesson', 'font-size、font-family、font-weight、line-height、text-align', true),
  ('C08', 'css', '02', 'CSS 尺寸單位', 'px、%、em、rem、vw、vh', '["px、%、em、rem、vw、vh"]'::jsonb, 0, 7, 2, 8, 'lesson', 'px、%、em、rem、vw、vh', true),
  ('C09', 'css', '02', '邊框與視覺效果', 'border、border-radius、box-shadow', '["border、border-radius、box-shadow"]'::jsonb, -1, 8, 2, 9, 'lesson', 'border、border-radius、box-shadow', true),
  ('C10', 'css', '02', '樣式挑戰', '製作個人資訊卡片', '["製作個人資訊卡片"]'::jsonb, 0, 9, 2, 10, 'unit-challenge', '製作個人資訊卡片', true),
  ('C11', 'css', '03', '盒模型 Box Model', 'margin、padding、border、content、box-sizing', '["margin、padding、border、content、box-sizing"]'::jsonb, 0, 10, 2, 11, 'lesson', 'margin、padding、border、content、box-sizing', true),
  ('C12', 'css', '03', '元素顯示方式', 'display、block、inline、inline-block、none', '["display、block、inline、inline-block、none"]'::jsonb, 1, 11, 2, 12, 'lesson', 'display、block、inline、inline-block、none', true),
  ('C13', 'css', '03', '尺寸與溢出', 'width、height、max-width、overflow', '["width、height、max-width、overflow"]'::jsonb, 0, 12, 2, 13, 'lesson', 'width、height、max-width、overflow', true),
  ('C14', 'css', '03', '元素定位與層級', 'position、relative、absolute、fixed、sticky、z-index', '["position、relative、absolute、fixed、sticky、z-index"]'::jsonb, -1, 13, 2, 14, 'lesson', 'position、relative、absolute、fixed、sticky、z-index', true),
  ('C15', 'css', '03', '定位挑戰', '製作帶有角標及固定導覽列的介面', '["製作帶有角標及固定導覽列的介面"]'::jsonb, 0, 14, 2, 15, 'unit-challenge', '製作帶有角標及固定導覽列的介面', true),
  ('C16', 'css', '04', '認識 Flexbox', 'display: flex、主軸、交叉軸', '["display: flex、主軸、交叉軸"]'::jsonb, 0, 15, 2, 16, 'lesson', 'display: flex、主軸、交叉軸', true),
  ('C17', 'css', '04', '排列方向與換行', 'flex-direction、flex-wrap', '["flex-direction、flex-wrap"]'::jsonb, 1, 16, 2, 17, 'lesson', 'flex-direction、flex-wrap', true),
  ('C18', 'css', '04', '元素對齊方式', 'justify-content、align-items、align-self、gap', '["justify-content、align-items、align-self、gap"]'::jsonb, 0, 17, 2, 18, 'lesson', 'justify-content、align-items、align-self、gap', true),
  ('C19', 'css', '04', 'Flex 元素尺寸', 'flex-grow、flex-shrink、flex-basis', '["flex-grow、flex-shrink、flex-basis"]'::jsonb, -1, 18, 2, 19, 'lesson', 'flex-grow、flex-shrink、flex-basis', true),
  ('C20', 'css', '04', 'Flexbox 挑戰', '導覽列、卡片排列、水平垂直置中', '["導覽列、卡片排列、水平垂直置中"]'::jsonb, 0, 19, 2, 20, 'unit-challenge', '導覽列、卡片排列、水平垂直置中', true),
  ('C21', 'css', '05', '認識 Grid', 'display: grid、grid-template-columns、rows、fr', '["display: grid、grid-template-columns、rows、fr"]'::jsonb, 0, 20, 2, 21, 'lesson', 'display: grid、grid-template-columns、rows、fr', true),
  ('C22', 'css', '05', '網格定位', 'grid-column、grid-row、grid-area', '["grid-column、grid-row、grid-area"]'::jsonb, 1, 21, 2, 22, 'lesson', 'grid-column、grid-row、grid-area', true),
  ('C23', 'css', '05', '彈性網格配置', 'repeat、minmax、auto-fit、auto-fill', '["repeat、minmax、auto-fit、auto-fill"]'::jsonb, 0, 22, 2, 23, 'lesson', 'repeat、minmax、auto-fit、auto-fill', true),
  ('C24', 'css', '05', 'Grid 挑戰', '製作商品列表或儀表板版面', '["製作商品列表或儀表板版面"]'::jsonb, -1, 23, 2, 24, 'unit-challenge', '製作商品列表或儀表板版面', true),
  ('C25', 'css', '06', '響應式網頁設計', 'Media Query、Breakpoint、Mobile First', '["Media Query、Breakpoint、Mobile First"]'::jsonb, 0, 24, 2, 25, 'lesson', 'Media Query、Breakpoint、Mobile First', true),
  ('C26', 'css', '06', '彈性版面與圖片', '流動式排版、max-width、clamp、object-fit', '["流動式排版、max-width、clamp、object-fit"]'::jsonb, 1, 25, 2, 26, 'lesson', '流動式排版、max-width、clamp、object-fit', true),
  ('C27', 'css', '06', '互動樣式與轉場', 'hover、focus-visible、transform、transition、減少動態效果', '["hover、focus-visible、transform、transition、減少動態效果"]'::jsonb, 0, 26, 2, 27, 'lesson', 'hover、focus-visible、transform、transition、減少動態效果', true),
  ('C28', 'css', '06', 'CSS 最終挑戰', '製作完整 RWD 響應式網站', '["製作完整 RWD 響應式網站"]'::jsonb, -1, 27, 2, 28, 'final-challenge', '製作完整 RWD 響應式網站', true),
  ('J01', 'javascript', '01', '認識 JavaScript', 'script、console.log、JS 執行方式', '["script、console.log、JS 執行方式"]'::jsonb, 0, 0, 2, 1, 'lesson', 'script、console.log、JS 執行方式', true),
  ('J02', 'javascript', '01', '變數與常數', 'let、const、var、變數命名', '["let、const、var、變數命名"]'::jsonb, 1, 1, 2, 2, 'lesson', 'let、const、var、變數命名', true),
  ('J03', 'javascript', '01', '資料型別', 'String、Number、Boolean、null、undefined、typeof', '["String、Number、Boolean、null、undefined、typeof"]'::jsonb, 0, 2, 2, 3, 'lesson', 'String、Number、Boolean、null、undefined、typeof', true),
  ('J04', 'javascript', '01', '運算與型別轉換', '算術運算子、賦值運算子、Number、String', '["算術運算子、賦值運算子、Number、String"]'::jsonb, -1, 3, 2, 4, 'lesson', '算術運算子、賦值運算子、Number、String', true),
  ('J05', 'javascript', '01', '字串處理', 'Template Literal、字串串接、length、includes', '["Template Literal、字串串接、length、includes"]'::jsonb, 0, 4, 2, 5, 'lesson', 'Template Literal、字串串接、length、includes', true),
  ('J06', 'javascript', '01', '基礎語法挑戰', '變數、資料型別、程式執行結果', '["變數、資料型別、程式執行結果"]'::jsonb, 1, 5, 2, 6, 'unit-challenge', '變數、資料型別、程式執行結果', true),
  ('J07', 'javascript', '02', '比較與邏輯運算', '===、==、!=、>、&&、邏輯或、!、Truthy、Falsy', '["===、==、!=、>、&&、邏輯或、!、Truthy、Falsy"]'::jsonb, 0, 6, 2, 7, 'lesson', '===、==、!=、>、&&、邏輯或、!、Truthy、Falsy', true),
  ('J08', 'javascript', '02', '條件判斷', 'if、else、else if', '["if、else、else if"]'::jsonb, 1, 7, 2, 8, 'lesson', 'if、else、else if', true),
  ('J09', 'javascript', '02', '多條件判斷', 'switch、case、三元運算子', '["switch、case、三元運算子"]'::jsonb, 0, 8, 2, 9, 'lesson', 'switch、case、三元運算子', true),
  ('J10', 'javascript', '02', 'For 迴圈', 'for、計數器、執行次數', '["for、計數器、執行次數"]'::jsonb, -1, 9, 2, 10, 'lesson', 'for、計數器、執行次數', true),
  ('J11', 'javascript', '02', 'While 與迴圈控制', 'while、break、continue、巢狀迴圈', '["while、break、continue、巢狀迴圈"]'::jsonb, 0, 10, 2, 11, 'lesson', 'while、break、continue、巢狀迴圈', true),
  ('J12', 'javascript', '02', '程式邏輯挑戰', '成績判斷、九九乘法、數字加總', '["成績判斷、九九乘法、數字加總"]'::jsonb, 1, 11, 2, 12, 'unit-challenge', '成績判斷、九九乘法、數字加總', true),
  ('J13', 'javascript', '03', '函式基礎', 'function、函式宣告、函式呼叫', '["function、函式宣告、函式呼叫"]'::jsonb, 0, 12, 2, 13, 'lesson', 'function、函式宣告、函式呼叫', true),
  ('J14', 'javascript', '03', '參數與回傳值', 'Parameter、Argument、return', '["Parameter、Argument、return"]'::jsonb, 1, 13, 2, 14, 'lesson', 'Parameter、Argument、return', true),
  ('J15', 'javascript', '03', '變數作用域', 'Scope、Global、Local、Block Scope', '["Scope、Global、Local、Block Scope"]'::jsonb, 0, 14, 2, 15, 'lesson', 'Scope、Global、Local、Block Scope', true),
  ('J16', 'javascript', '03', '箭頭函式', 'Arrow Function、簡寫、隱式回傳', '["Arrow Function、簡寫、隱式回傳"]'::jsonb, -1, 15, 2, 16, 'lesson', 'Arrow Function、簡寫、隱式回傳', true),
  ('J17', 'javascript', '03', '程式除錯基礎', 'SyntaxError、ReferenceError、TypeError、DevTools', '["SyntaxError、ReferenceError、TypeError、DevTools"]'::jsonb, 0, 16, 2, 17, 'lesson', 'SyntaxError、ReferenceError、TypeError、DevTools', true),
  ('J18', 'javascript', '03', '函式挑戰', '將重複的程式邏輯封裝成函式', '["將重複的程式邏輯封裝成函式"]'::jsonb, 1, 17, 2, 18, 'unit-challenge', '將重複的程式邏輯封裝成函式', true),
  ('J19', 'javascript', '04', '陣列基礎', 'Array、Index、length、push、pop、slice、splice', '["Array、Index、length、push、pop、slice、splice"]'::jsonb, 0, 18, 2, 19, 'lesson', 'Array、Index、length、push、pop、slice、splice', true),
  ('J20', 'javascript', '04', '陣列走訪', 'for...of、forEach、Callback Function', '["for...of、forEach、Callback Function"]'::jsonb, 1, 19, 2, 20, 'lesson', 'for...of、forEach、Callback Function', true),
  ('J21', 'javascript', '04', '物件基礎', 'Object、Key、Value、屬性存取', '["Object、Key、Value、屬性存取"]'::jsonb, 0, 20, 2, 21, 'lesson', 'Object、Key、Value、屬性存取', true),
  ('J22', 'javascript', '04', '陣列資料處理', 'map、filter、find、some', '["map、filter、find、some"]'::jsonb, -1, 21, 2, 22, 'lesson', 'map、filter、find、some', true),
  ('J23', 'javascript', '04', 'ES6 資料操作', 'Destructuring、Spread、Rest', '["Destructuring、Spread、Rest"]'::jsonb, 0, 22, 2, 23, 'lesson', 'Destructuring、Spread、Rest', true),
  ('J24', 'javascript', '04', '資料處理挑戰', '商品篩選、學生成績、資料清單', '["商品篩選、學生成績、資料清單"]'::jsonb, 1, 23, 2, 24, 'unit-challenge', '商品篩選、學生成績、資料清單', true),
  ('J25', 'javascript', '05', '認識 DOM', 'Document、querySelector、querySelectorAll', '["Document、querySelector、querySelectorAll"]'::jsonb, 0, 24, 2, 25, 'lesson', 'Document、querySelector、querySelectorAll', true),
  ('J26', 'javascript', '05', '修改網頁內容', 'textContent、value、style、classList', '["textContent、value、style、classList"]'::jsonb, 1, 25, 2, 26, 'lesson', 'textContent、value、style、classList', true),
  ('J27', 'javascript', '05', '動態操作元素', 'createElement、append、remove', '["createElement、append、remove"]'::jsonb, 0, 26, 2, 27, 'lesson', 'createElement、append、remove', true),
  ('J28', 'javascript', '05', '事件處理', 'addEventListener、click、input、change、Event', '["addEventListener、click、input、change、Event"]'::jsonb, -1, 27, 2, 28, 'lesson', 'addEventListener、click、input、change、Event', true),
  ('J29', 'javascript', '05', '表單與事件控制', 'submit、preventDefault、event.target、輸入驗證', '["submit、preventDefault、event.target、輸入驗證"]'::jsonb, 0, 28, 2, 29, 'lesson', 'submit、preventDefault、event.target、輸入驗證', true),
  ('J30', 'javascript', '05', '網頁互動挑戰', '計數器、待辦清單、動態新增與刪除', '["計數器、待辦清單、動態新增與刪除"]'::jsonb, 1, 29, 2, 30, 'unit-challenge', '計數器、待辦清單、動態新增與刪除', true),
  ('J31', 'javascript', '06', 'JavaScript 模組', 'import、export、模組化概念', '["import、export、模組化概念"]'::jsonb, 0, 30, 2, 31, 'lesson', 'import、export、模組化概念', true),
  ('J32', 'javascript', '06', 'JSON 與本地儲存', 'JSON.parse、JSON.stringify、LocalStorage', '["JSON.parse、JSON.stringify、LocalStorage"]'::jsonb, 1, 31, 2, 32, 'lesson', 'JSON.parse、JSON.stringify、LocalStorage', true),
  ('J33', 'javascript', '06', '非同步程式概念', '同步與非同步、Promise、async、await', '["同步與非同步、Promise、async、await"]'::jsonb, 0, 32, 2, 33, 'lesson', '同步與非同步、Promise、async、await', true),
  ('J34', 'javascript', '06', 'API 資料串接', 'fetch、HTTP Request、Response、response.ok', '["fetch、HTTP Request、Response、response.ok"]'::jsonb, -1, 33, 2, 34, 'lesson', 'fetch、HTTP Request、Response、response.ok', true),
  ('J35', 'javascript', '06', '錯誤處理', 'try、catch、finally、載入與錯誤狀態', '["try、catch、finally、載入與錯誤狀態"]'::jsonb, 0, 34, 2, 35, 'lesson', 'try、catch、finally、載入與錯誤狀態', true),
  ('J36', 'javascript', '06', 'JavaScript 最終挑戰', '製作具有 API 搜尋與收藏功能的網站', '["製作具有 API 搜尋與收藏功能的網站"]'::jsonb, 1, 35, 2, 36, 'final-challenge', '製作具有 API 搜尋與收藏功能的網站', true),
  ('R01', 'react', '01', '認識 React', 'React、SPA、npm、Vite、專案結構', '["React、SPA、npm、Vite、專案結構"]'::jsonb, 0, 0, 2, 1, 'lesson', 'React、SPA、npm、Vite、專案結構', true),
  ('R02', 'react', '01', 'JSX 語法', 'JSX、JavaScript 表達式、Fragment、className', '["JSX、JavaScript 表達式、Fragment、className"]'::jsonb, 1, 1, 2, 2, 'lesson', 'JSX、JavaScript 表達式、Fragment、className', true),
  ('R03', 'react', '01', '元件 Component', 'Function Component、元件命名與組合', '["Function Component、元件命名與組合"]'::jsonb, 0, 2, 2, 3, 'lesson', 'Function Component、元件命名與組合', true),
  ('R04', 'react', '01', 'Props 資料傳遞', 'Props、children、父子元件', '["Props、children、父子元件"]'::jsonb, -1, 3, 2, 4, 'lesson', 'Props、children、父子元件', true),
  ('R05', 'react', '01', '元件挑戰', '建立可重複使用的商品卡片元件', '["建立可重複使用的商品卡片元件"]'::jsonb, 0, 4, 2, 5, 'unit-challenge', '建立可重複使用的商品卡片元件', true),
  ('R06', 'react', '02', '條件渲染', 'Conditional Rendering、三元運算子、條件顯示', '["Conditional Rendering、三元運算子、條件顯示"]'::jsonb, 0, 5, 2, 6, 'lesson', 'Conditional Rendering、三元運算子、條件顯示', true),
  ('R07', 'react', '02', '列表渲染', 'map、key、動態列表', '["map、key、動態列表"]'::jsonb, 1, 6, 2, 7, 'lesson', 'map、key、動態列表', true),
  ('R08', 'react', '02', 'React 事件處理', 'onClick、onChange、Event Handler', '["onClick、onChange、Event Handler"]'::jsonb, 0, 7, 2, 8, 'lesson', 'onClick、onChange、Event Handler', true),
  ('R09', 'react', '02', 'useState 狀態管理', 'State、Setter、Re-render', '["State、Setter、Re-render"]'::jsonb, -1, 8, 2, 9, 'lesson', 'State、Setter、Re-render', true),
  ('R10', 'react', '02', '互動挑戰', '計數器、收藏按鈕、顯示切換', '["計數器、收藏按鈕、顯示切換"]'::jsonb, 0, 9, 2, 10, 'unit-challenge', '計數器、收藏按鈕、顯示切換', true),
  ('R11', 'react', '03', '狀態更新機制', 'State Snapshot、Previous State、函式型更新', '["State Snapshot、Previous State、函式型更新"]'::jsonb, 0, 10, 2, 11, 'lesson', 'State Snapshot、Previous State、函式型更新', true),
  ('R12', 'react', '03', '陣列與物件狀態', 'Immutable Update、Spread、更新與刪除資料', '["Immutable Update、Spread、更新與刪除資料"]'::jsonb, 1, 11, 2, 12, 'lesson', 'Immutable Update、Spread、更新與刪除資料', true),
  ('R13', 'react', '03', 'React 表單', 'Controlled Component、value、onChange、onSubmit', '["Controlled Component、value、onChange、onSubmit"]'::jsonb, 0, 12, 2, 13, 'lesson', 'Controlled Component、value、onChange、onSubmit', true),
  ('R14', 'react', '03', '元件間的狀態共享', 'Lifting State Up、Props Callback、Derived State', '["Lifting State Up、Props Callback、Derived State"]'::jsonb, -1, 13, 2, 14, 'lesson', 'Lifting State Up、Props Callback、Derived State', true),
  ('R15', 'react', '03', '資料管理挑戰', 'React 待辦清單、搜尋與篩選', '["React 待辦清單、搜尋與篩選"]'::jsonb, 0, 14, 2, 15, 'unit-challenge', 'React 待辦清單、搜尋與篩選', true),
  ('R16', 'react', '04', '認識 useEffect', 'Effect、外部系統同步、事件與 Effect 的差異', '["Effect、外部系統同步、事件與 Effect 的差異"]'::jsonb, 0, 15, 2, 16, 'lesson', 'Effect、外部系統同步、事件與 Effect 的差異', true),
  ('R17', 'react', '04', '依賴與清除機制', 'Dependency Array、Cleanup、Effect 執行時機', '["Dependency Array、Cleanup、Effect 執行時機"]'::jsonb, 1, 16, 2, 17, 'lesson', 'Dependency Array、Cleanup、Effect 執行時機', true),
  ('R18', 'react', '04', 'React API 串接', 'fetch、async/await、資料取得', '["fetch、async/await、資料取得"]'::jsonb, 0, 17, 2, 18, 'lesson', 'fetch、async/await、資料取得', true),
  ('R19', 'react', '04', '非同步資料狀態', 'Loading、Error、Empty State、過期請求處理', '["Loading、Error、Empty State、過期請求處理"]'::jsonb, -1, 18, 2, 19, 'lesson', 'Loading、Error、Empty State、過期請求處理', true),
  ('R20', 'react', '04', 'API 挑戰', '建立外部資料搜尋與顯示功能', '["建立外部資料搜尋與顯示功能"]'::jsonb, 0, 19, 2, 20, 'unit-challenge', '建立外部資料搜尋與顯示功能', true),
  ('R21', 'react', '05', 'React Router 基礎', 'BrowserRouter、Routes、Route', '["BrowserRouter、Routes、Route"]'::jsonb, 0, 20, 2, 21, 'lesson', 'BrowserRouter、Routes、Route', true),
  ('R22', 'react', '05', '導覽與動態路由', 'Link、useNavigate、useParams', '["Link、useNavigate、useParams"]'::jsonb, 1, 21, 2, 22, 'lesson', 'Link、useNavigate、useParams', true),
  ('R23', 'react', '05', 'Context 共用狀態', 'createContext、Provider、useContext', '["createContext、Provider、useContext"]'::jsonb, 0, 22, 2, 23, 'lesson', 'createContext、Provider、useContext', true),
  ('R24', 'react', '05', '多頁面挑戰', '商品列表、商品詳情、收藏頁面', '["商品列表、商品詳情、收藏頁面"]'::jsonb, -1, 23, 2, 24, 'unit-challenge', '商品列表、商品詳情、收藏頁面', true),
  ('R25', 'react', '06', 'useRef 應用', 'Ref、DOM 參照、focus、跨渲染保存資料', '["Ref、DOM 參照、focus、跨渲染保存資料"]'::jsonb, 0, 24, 2, 25, 'lesson', 'Ref、DOM 參照、focus、跨渲染保存資料', true),
  ('R26', 'react', '06', '自訂 Hooks', 'Custom Hook、重複邏輯抽離、Hooks 使用規則', '["Custom Hook、重複邏輯抽離、Hooks 使用規則"]'::jsonb, 1, 25, 2, 26, 'lesson', 'Custom Hook、重複邏輯抽離、Hooks 使用規則', true),
  ('R27', 'react', '06', '專案整理與除錯', 'React DevTools、元件拆分、資料夾結構、Build', '["React DevTools、元件拆分、資料夾結構、Build"]'::jsonb, 0, 26, 2, 27, 'lesson', 'React DevTools、元件拆分、資料夾結構、Build', true),
  ('R28', 'react', '06', 'React 最終挑戰', '製作完整商品搜尋與收藏系統', '["製作完整商品搜尋與收藏系統"]'::jsonb, -1, 27, 2, 28, 'final-challenge', '製作完整商品搜尋與收藏系統', true),
  ('G01', 'git', '01', '認識 Git', '版本控制、Repository、Git 與 GitHub 的差異', '["版本控制、Repository、Git 與 GitHub 的差異"]'::jsonb, 0, 0, 2, 1, 'lesson', '版本控制、Repository、Git 與 GitHub 的差異', true),
  ('G02', 'git', '01', 'Git 環境與初始化', 'git config、git init', '["git config、git init"]'::jsonb, 1, 1, 2, 2, 'lesson', 'git config、git init', true),
  ('G03', 'git', '01', '檔案追蹤與暫存', 'git status、git add、Staging Area', '["git status、git add、Staging Area"]'::jsonb, 0, 2, 2, 3, 'lesson', 'git status、git add、Staging Area', true),
  ('G04', 'git', '01', '提交與版本紀錄', 'git commit、git log、Commit Message', '["git commit、git log、Commit Message"]'::jsonb, -1, 3, 2, 4, 'lesson', 'git commit、git log、Commit Message', true),
  ('G05', 'git', '01', '版本控制挑戰', '建立儲存庫並完成第一次版本提交', '["建立儲存庫並完成第一次版本提交"]'::jsonb, 0, 4, 2, 5, 'unit-challenge', '建立儲存庫並完成第一次版本提交', true),
  ('G06', 'git', '02', '比對檔案差異', 'git diff、git diff --staged、git show', '["git diff、git diff --staged、git show"]'::jsonb, 0, 5, 2, 6, 'lesson', 'git diff、git diff --staged、git show', true),
  ('G07', 'git', '02', '還原檔案', 'git restore、git restore --staged', '["git restore、git restore --staged"]'::jsonb, 1, 6, 2, 7, 'lesson', 'git restore、git restore --staged', true),
  ('G08', 'git', '02', '撤銷版本變更', 'git revert、git reset 的差異與風險', '["git revert、git reset 的差異與風險"]'::jsonb, 0, 7, 2, 8, 'lesson', 'git revert、git reset 的差異與風險', true),
  ('G09', 'git', '02', '忽略指定檔案', '.gitignore、node_modules、.env', '[".gitignore、node_modules、.env"]'::jsonb, -1, 8, 2, 9, 'lesson', '.gitignore、node_modules、.env', true),
  ('G10', 'git', '02', '版本修正挑戰', '修正錯誤提交、移除暫存、還原檔案', '["修正錯誤提交、移除暫存、還原檔案"]'::jsonb, 0, 9, 2, 10, 'unit-challenge', '修正錯誤提交、移除暫存、還原檔案', true),
  ('G11', 'git', '03', '分支基礎', 'Branch、HEAD、main', '["Branch、HEAD、main"]'::jsonb, 0, 10, 2, 11, 'lesson', 'Branch、HEAD、main', true),
  ('G12', 'git', '03', '建立與切換分支', 'git branch、git switch、git switch -c', '["git branch、git switch、git switch -c"]'::jsonb, 1, 11, 2, 12, 'lesson', 'git branch、git switch、git switch -c', true),
  ('G13', 'git', '03', '分支合併', 'git merge、Fast-forward、Merge Commit', '["git merge、Fast-forward、Merge Commit"]'::jsonb, 0, 12, 2, 13, 'lesson', 'git merge、Fast-forward、Merge Commit', true),
  ('G14', 'git', '03', '合併衝突', 'Merge Conflict、衝突標記、衝突解決', '["Merge Conflict、衝突標記、衝突解決"]'::jsonb, -1, 13, 2, 14, 'lesson', 'Merge Conflict、衝突標記、衝突解決', true),
  ('G15', 'git', '03', '分支挑戰', '建立功能分支、完成開發並合併', '["建立功能分支、完成開發並合併"]'::jsonb, 0, 14, 2, 15, 'unit-challenge', '建立功能分支、完成開發並合併', true),
  ('G16', 'git', '04', '遠端儲存庫', 'git remote、git clone、origin', '["git remote、git clone、origin"]'::jsonb, 0, 15, 2, 16, 'lesson', 'git remote、git clone、origin', true),
  ('G17', 'git', '04', '推送遠端版本', 'git push、Upstream、git push -u', '["git push、Upstream、git push -u"]'::jsonb, 1, 16, 2, 17, 'lesson', 'git push、Upstream、git push -u', true),
  ('G18', 'git', '04', '取得遠端更新', 'git fetch、git pull、rebase 基礎觀念', '["git fetch、git pull、rebase 基礎觀念"]'::jsonb, 0, 17, 2, 18, 'lesson', 'git fetch、git pull、rebase 基礎觀念', true),
  ('G19', 'git', '04', '團隊協作流程', 'Pull Request、Code Review、Feature Branch', '["Pull Request、Code Review、Feature Branch"]'::jsonb, -1, 18, 2, 19, 'lesson', 'Pull Request、Code Review、Feature Branch', true),
  ('G20', 'git', '04', 'Git 最終挑戰', '團隊分支開發、PR 合併與 GitHub Pages 部署', '["團隊分支開發、PR 合併與 GitHub Pages 部署"]'::jsonb, 0, 19, 2, 20, 'final-challenge', '團隊分支開發、PR 合併與 GitHub Pages 部署', true)
ON CONFLICT (id) DO UPDATE SET
  category_id = EXCLUDED.category_id, unit_id = EXCLUDED.unit_id,
  title = EXCLUDED.title, description = EXCLUDED.description,
  learning_items = EXCLUDED.learning_items, position_x = EXCLUDED.position_x,
  position_y = EXCLUDED.position_y, catalog_version = EXCLUDED.catalog_version,
  sort_order = EXCLUDED.sort_order, node_type = EXCLUDED.node_type,
  topic = EXCLUDED.topic, active = true, updated_at = now();

DELETE FROM skill_prerequisites
WHERE skill_id IN ('H01', 'H02', 'H03', 'H04', 'H05', 'H06', 'H07', 'H08', 'H09', 'H10', 'H11', 'H12', 'H13', 'H14', 'H15', 'H16', 'H17', 'H18', 'H19', 'H20', 'C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'C17', 'C18', 'C19', 'C20', 'C21', 'C22', 'C23', 'C24', 'C25', 'C26', 'C27', 'C28', 'J01', 'J02', 'J03', 'J04', 'J05', 'J06', 'J07', 'J08', 'J09', 'J10', 'J11', 'J12', 'J13', 'J14', 'J15', 'J16', 'J17', 'J18', 'J19', 'J20', 'J21', 'J22', 'J23', 'J24', 'J25', 'J26', 'J27', 'J28', 'J29', 'J30', 'J31', 'J32', 'J33', 'J34', 'J35', 'J36', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'R16', 'R17', 'R18', 'R19', 'R20', 'R21', 'R22', 'R23', 'R24', 'R25', 'R26', 'R27', 'R28', 'G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G07', 'G08', 'G09', 'G10', 'G11', 'G12', 'G13', 'G14', 'G15', 'G16', 'G17', 'G18', 'G19', 'G20') OR prerequisite_skill_id IN ('H01', 'H02', 'H03', 'H04', 'H05', 'H06', 'H07', 'H08', 'H09', 'H10', 'H11', 'H12', 'H13', 'H14', 'H15', 'H16', 'H17', 'H18', 'H19', 'H20', 'C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'C17', 'C18', 'C19', 'C20', 'C21', 'C22', 'C23', 'C24', 'C25', 'C26', 'C27', 'C28', 'J01', 'J02', 'J03', 'J04', 'J05', 'J06', 'J07', 'J08', 'J09', 'J10', 'J11', 'J12', 'J13', 'J14', 'J15', 'J16', 'J17', 'J18', 'J19', 'J20', 'J21', 'J22', 'J23', 'J24', 'J25', 'J26', 'J27', 'J28', 'J29', 'J30', 'J31', 'J32', 'J33', 'J34', 'J35', 'J36', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'R16', 'R17', 'R18', 'R19', 'R20', 'R21', 'R22', 'R23', 'R24', 'R25', 'R26', 'R27', 'R28', 'G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G07', 'G08', 'G09', 'G10', 'G11', 'G12', 'G13', 'G14', 'G15', 'G16', 'G17', 'G18', 'G19', 'G20');
INSERT INTO skill_prerequisites(skill_id, prerequisite_skill_id) VALUES
  ('H02', 'H01'),
  ('H03', 'H02'),
  ('H04', 'H03'),
  ('H05', 'H04'),
  ('H06', 'H05'),
  ('H07', 'H06'),
  ('H08', 'H07'),
  ('H09', 'H08'),
  ('H10', 'H09'),
  ('H11', 'H10'),
  ('H12', 'H11'),
  ('H13', 'H12'),
  ('H14', 'H13'),
  ('H15', 'H14'),
  ('H16', 'H15'),
  ('H17', 'H16'),
  ('H18', 'H17'),
  ('H19', 'H18'),
  ('H20', 'H19'),
  ('C02', 'C01'),
  ('C03', 'C02'),
  ('C04', 'C03'),
  ('C05', 'C04'),
  ('C06', 'C05'),
  ('C07', 'C06'),
  ('C08', 'C07'),
  ('C09', 'C08'),
  ('C10', 'C09'),
  ('C11', 'C10'),
  ('C12', 'C11'),
  ('C13', 'C12'),
  ('C14', 'C13'),
  ('C15', 'C14'),
  ('C16', 'C15'),
  ('C17', 'C16'),
  ('C18', 'C17'),
  ('C19', 'C18'),
  ('C20', 'C19'),
  ('C21', 'C20'),
  ('C22', 'C21'),
  ('C23', 'C22'),
  ('C24', 'C23'),
  ('C25', 'C24'),
  ('C26', 'C25'),
  ('C27', 'C26'),
  ('C28', 'C27'),
  ('J02', 'J01'),
  ('J03', 'J02'),
  ('J04', 'J03'),
  ('J05', 'J04'),
  ('J06', 'J05'),
  ('J07', 'J06'),
  ('J08', 'J07'),
  ('J09', 'J08'),
  ('J10', 'J09'),
  ('J11', 'J10'),
  ('J12', 'J11'),
  ('J13', 'J12'),
  ('J14', 'J13'),
  ('J15', 'J14'),
  ('J16', 'J15'),
  ('J17', 'J16'),
  ('J18', 'J17'),
  ('J19', 'J18'),
  ('J20', 'J19'),
  ('J21', 'J20'),
  ('J22', 'J21'),
  ('J23', 'J22'),
  ('J24', 'J23'),
  ('J25', 'J24'),
  ('J26', 'J25'),
  ('J27', 'J26'),
  ('J28', 'J27'),
  ('J29', 'J28'),
  ('J30', 'J29'),
  ('J31', 'J30'),
  ('J32', 'J31'),
  ('J33', 'J32'),
  ('J34', 'J33'),
  ('J35', 'J34'),
  ('J36', 'J35'),
  ('R02', 'R01'),
  ('R03', 'R02'),
  ('R04', 'R03'),
  ('R05', 'R04'),
  ('R06', 'R05'),
  ('R07', 'R06'),
  ('R08', 'R07'),
  ('R09', 'R08'),
  ('R10', 'R09'),
  ('R11', 'R10'),
  ('R12', 'R11'),
  ('R13', 'R12'),
  ('R14', 'R13'),
  ('R15', 'R14'),
  ('R16', 'R15'),
  ('R17', 'R16'),
  ('R18', 'R17'),
  ('R19', 'R18'),
  ('R20', 'R19'),
  ('R21', 'R20'),
  ('R22', 'R21'),
  ('R23', 'R22'),
  ('R24', 'R23'),
  ('R25', 'R24'),
  ('R26', 'R25'),
  ('R27', 'R26'),
  ('R28', 'R27'),
  ('G02', 'G01'),
  ('G03', 'G02'),
  ('G04', 'G03'),
  ('G05', 'G04'),
  ('G06', 'G05'),
  ('G07', 'G06'),
  ('G08', 'G07'),
  ('G09', 'G08'),
  ('G10', 'G09'),
  ('G11', 'G10'),
  ('G12', 'G11'),
  ('G13', 'G12'),
  ('G14', 'G13'),
  ('G15', 'G14'),
  ('G16', 'G15'),
  ('G17', 'G16'),
  ('G18', 'G17'),
  ('G19', 'G18'),
  ('G20', 'G19')
ON CONFLICT DO NOTHING;

ALTER TABLE skills
  ADD CONSTRAINT skills_active_unit_required CHECK (NOT active OR unit_id IS NOT NULL);

DO $$
DECLARE
  active_tracks INTEGER;
  active_units INTEGER;
  active_nodes INTEGER;
  prerequisite_edges INTEGER;
BEGIN
  SELECT count(*) INTO active_tracks FROM skill_categories WHERE active = true;
  SELECT count(*) INTO active_units FROM skill_units u
    JOIN skill_categories c ON c.id = u.category_id WHERE c.active = true;
  SELECT count(*) INTO active_nodes FROM skills s
    JOIN skill_categories c ON c.id = s.category_id WHERE s.active = true AND c.active = true;
  SELECT count(*) INTO prerequisite_edges FROM skill_prerequisites p
    JOIN skills s ON s.id = p.skill_id
    JOIN skill_categories c ON c.id = s.category_id
    WHERE s.active = true AND c.active = true;
  IF active_tracks <> 5 OR active_units <> 26 OR active_nodes <> 132 OR prerequisite_edges <> 127 THEN
    RAISE EXCEPTION 'B-01 curriculum integrity failed: tracks %, units %, nodes %, prerequisite edges %',
      active_tracks, active_units, active_nodes, prerequisite_edges;
  END IF;
END $$;
