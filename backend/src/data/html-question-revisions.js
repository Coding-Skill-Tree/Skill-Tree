// Authored HTML question revisions. Each item is independently answerable.
// Code samples are stored with the question so quiz takers need no tutorial view.
const question = (id, prompt, code, choices, answer, explanation, notes) => ({
  id,
  prompt,
  codeSnippet: code,
  choices,
  correctChoices: [answer],
  explanation,
  choiceExplanations: notes,
});

const nodes = {
  H01: [
    question('H01-Q001', 'HTML 在製作網頁時，主要負責什麼？', null, ['組織網頁內容並標示內容角色', '指定文字顏色和版面間距', '回應按鈕點擊並更新資料'], 0, 'HTML 使用元素和屬性組織網頁內容；CSS 處理呈現樣式，JavaScript 可加入互動。', ['正確。HTML 負責內容結構和語意。', '顏色和間距主要由 CSS 控制。', '點擊回應和動態更新通常由 JavaScript 處理。']),
    question('H01-Q002', '若要把標題文字標記成頁面主標題，應由哪種技術提供這個內容角色？', null, ['HTML', 'CSS', 'JavaScript'], 0, 'h1 等 HTML 元素標記內容角色；CSS 可改變呈現樣式，但不負責指定此語意。', ['正確。主標題角色由 HTML 的 h1 元素表示。', 'CSS 可以改變外觀，不能代替 h1 的標題語意。', 'JavaScript 可操作頁面，但不是主標題語意的標記方式。']),
    question('H01-Q003', '按鈕需要在使用者點擊後顯示「已加入」。哪項分工最恰當？', null, ['HTML 建立按鈕，JavaScript 處理點擊後更新文字', 'CSS 建立按鈕功能，HTML 只設定顏色', 'JavaScript 取代所有 HTML 內容與標記'], 0, 'HTML 建立按鈕及初始內容，JavaScript 可處理點擊事件並更新文字。', ['正確。兩種技術各自處理結構和互動。', 'CSS 處理樣式，不能單獨建立按鈕互動。', 'JavaScript 不必取代 HTML，且 HTML 仍提供內容結構。']),
    question('H01-Q004', '哪項需求最適合交由 CSS 處理？', null, ['讓段落文字呈現深藍色', '把文字標記為一個段落', '按下按鈕後送出表單'], 0, 'CSS 主要控制呈現樣式；段落語意屬於 HTML，按鈕送出行為則由表單和程式互動共同處理。', ['正確。文字顏色是呈現樣式。', '段落角色由 HTML 的 p 元素標示。', '提交表單通常由 HTML 表單機制發起，也可由 JavaScript 加入互動邏輯。']),
    question('H01-Q005', '閱讀下方標記，哪一項是 HTML 在這個頁面中的主要工作？', '<h1>課程報名</h1><p>選擇一個班級。</p><button>查看班級</button>', ['建立標題、段落和按鈕等內容結構', '決定標題使用深綠色及置中排版', '讓按鈕點擊後載入班級資料'], 0, 'h1、p 和 button 是 HTML 元素，用來組織內容；顏色排版屬 CSS，載入資料的行為通常由 JavaScript 處理。', ['正確。範例提供標題、說明和按鈕的結構。', '範例沒有 CSS 規則，樣式不是這些元素的 HTML 語意。', '範例沒有實作載入資料的互動程式。']),
    question('H01-Q006', '下方程式同時包含 HTML、CSS 和 JavaScript。哪一段負責按鈕被點擊後改變文字？', '<button id="join">加入</button><style>button { color: green; }</style><script>document.querySelector("#join").addEventListener("click", (event) => { event.currentTarget.textContent = "已加入"; });</script>', ['`<button id="join">加入</button>`', '`button { color: green; }`', '`addEventListener("click", ...)` 這段 JavaScript'], 2, 'button 是 HTML 結構，style 規則設定外觀，JavaScript 的 click 事件監聽器在點擊後改變按鈕文字。', ['這段 HTML 建立按鈕，但不處理點擊後更新文字。', '這段 CSS 設定按鈕顏色。', '正確。事件監聽器執行點擊後的互動行為。']),
    question('H01-Q007', '頁面中看得到 `<button>送出</button>`，但按鈕沒有預期的資料提交行為。哪個判斷最合理？', null, ['HTML 元素提供按鈕結構，還要確認它是否位於可提交的 form，或有無 JavaScript 行為', '只要 button 有文字，瀏覽器就會自動把資料送到伺服器', '改變按鈕顏色就能讓它開始提交資料'], 0, 'button 提供控制項本身；提交行為取決於它的 type、所屬 form、表單設定或相關 JavaScript。', ['正確。應檢查按鈕與表單或互動程式的關係。', '按鈕文字本身不會建立資料提交目的地或表單欄位。', '顏色是外觀，不會新增提交功能。']),
    question('H01-Q008', '要建立一個可讀、可操作的課程報名頁，哪種分工最完整？', null, ['HTML 組織標題、欄位和按鈕；CSS 設定外觀；JavaScript 在需要時處理互動', '只用 CSS 寫標題和表單，HTML 不需要參與', '只用 JavaScript 設定顏色、內容角色和所有頁面結構'], 0, 'HTML、CSS 和 JavaScript 分別側重內容結構、視覺呈現和互動行為，依需求合作完成頁面。', ['正確。三者分工清楚，也保留 HTML 作為內容結構基礎。', 'CSS 不會取代 HTML 的內容結構和語意。', 'JavaScript 可以操作頁面，但不能取代清楚的 HTML 標記，也不負責 CSS 樣式規則。']),
  ],
  H04: [
    question('H04-Q006', '一個 h2 章節內還有次級子章節，子章節標題應使用哪個元素？', '<h2>報名方式</h2>\n<h3>線上報名</h3>', ['`<h3>`', '`<h2>`', '`<p>`', '`<h1>`'], 0, 'h2 章節下的下一層子章節使用 h3。標題層級應反映內容關係，字體大小則可用 CSS 調整。', ['正確。h3 表示 h2 之下的次級標題。', 'h2 會和父章節保持相同層級。', 'p 表示段落，不是標題。', 'h1 通常是頁面或主要內容的最高層標題，這裡不應跳過父層。']),
  ],
  H05: [
    question('H05-Q006', '在下方文件中，哪個安排會把文件標題放在中繼資料區，並把主標題和介紹顯示在頁面正文？', '<!doctype html>\n<html lang="zh-Hant">\n<head><title>課程介紹</title></head>\n<body><h1>HTML 入門</h1><p>從文件結構開始。</p></body>\n</html>', ['title 和 h1 都放在 head', 'title 放在 head，h1 和 p 放在 body', 'title 放在 body，h1 放在 html 外'], 1, 'title 是 head 中的文件中繼資料；h1 和 p 是 body 中可見的正文內容。', ['h1 和 p 是正文內容，應放在 body。', '正確。title 放在 head，主標題和介紹段落放在 body。', '可見正文應放在 body，不能放在 html 外。']),
  ],
  H06: [
    question('H06-Q003', '在 `<ul>` 中要列出「茶」和「咖啡」兩個清單項目，每個項目應使用哪個元素？', null, ['<ol>', '<li>', '<nav>'], 1, 'li 表示清單項目，可放在 ul 或 ol 中。', ['ol 表示有序清單的外層容器。', '正確。茶和咖啡各自是 li 清單項目。', 'nav 表示導覽連結區，不是清單項目元素。']),
    question('H06-Q006', '三種學習資源可以任意調整順序，且不會改變意思。以下哪種標記符合這項需求？', '<ul><li>文件</li><li>範例</li><li>練習</li></ul>', ['使用 ol，並以 li 標記每項資源', '使用 ul，並以 li 標記每項資源', '直接把三個 li 放在 p 元素中'], 1, 'ul 表示項目順序不構成流程；每一項資源都應放在 li 中。', ['ol 表示順序有意義的清單，與題目條件不符。', '正確。ul 加上各自的 li 能表示並列選項。', 'li 應放在 ul 或 ol 中，不應直接放在 p 中。']),
  ],
  H08: [
    question('H08-Q001', '目前文件網址是 /blog/index.html。要連到網站根目錄下的 images/logo.png，應使用哪個路徑？', null, ['images/logo.png', '../images/logo.png', '/images/logo.png'], 2, '以 / 開頭的路徑從網站根目錄解析，因此 /images/logo.png 指向目標檔案。', ['這會相對於 /blog/，解析成 /blog/images/logo.png。', '這會先回到上一層，解析成 /images/logo.png，但題目要比較根目錄寫法。', '正確。前置斜線表示從網站根目錄開始。']),
    question('H08-Q002', '目前文件位於 /courses/index.html。以下哪個 href 會前往同層的 lesson.html？', null, ['lesson.html', '/lesson.html', '../lesson.html'], 0, '相對路徑 lesson.html 以目前文件所在的 /courses/ 目錄為起點。', ['正確。它會解析成 /courses/lesson.html。', '這會指向網站根目錄的 /lesson.html。', '這會回到上一層，解析成 /lesson.html。']),
    question('H08-Q003', '頁面網址是 /guide/start.html，圖片檔案位於 /guide/assets/map.png。哪段標記能載入該圖片？', '<img src="assets/map.png" alt="安裝步驟地圖">', ['<img href="assets/map.png" alt="安裝步驟地圖">', '<img src="assets/map.png" alt="安裝步驟地圖">', '<image src="assets/map.png" alt="安裝步驟地圖">'], 1, 'img 使用 src 指定圖片資源，且相對路徑從 /guide/start.html 所在的 /guide/ 解析。', ['img 的資源位置由 src 指定，href 不適用於 img。', '正確。src 會解析成 /guide/assets/map.png，alt 提供替代文字。', 'HTML 顯示圖片使用 img 元素，不是 image。']),
    question('H08-Q004', '文件在 /pages/team/profile.html，想連回網站根目錄的 /index.html。哪個 href 才是根目錄絕對路徑？', null, ['../../index.html', '/index.html', 'index.html'], 1, '根目錄路徑以 / 開頭，不受目前文件所在子目錄影響。', ['這是相對路徑，從 /pages/team/ 回退兩層才到根目錄。', '正確。它直接從網站根目錄指向 index.html。', '這會指向 /pages/team/index.html。']),
    question('H08-Q005', '網站將 guide.html 移到 /docs/ 後，頁面中的圖片連結仍指向不存在的路徑。哪項檢查最能定位問題？', null, ['確認相對路徑是否仍以新文件所在的 /docs/ 為起點解析', '把所有圖片路徑改成目前電腦的桌面完整路徑', '將 img 的 src 改成 href'], 0, '相對路徑以目前文件網址位置為基準；移動文件後，同一段相對路徑可能指向不同位置。', ['正確。先依新位置展開相對路徑，再確認實際檔案位置。', '本機桌面路徑不會成為網站可用的公開資源路徑。', 'img 使用 src 載入圖片，改成 href 不會修好路徑。']),
  ],
  H09: [
    question('H09-Q001', '文章中的資訊圖說明「三種回收分類及各自比例」。替代文字最應包含什麼？', null, ['能傳達圖表主要資訊的文字描述', '檔案名稱和副檔名', '「這是一張圖片」'], 0, '資訊圖片的 alt 應傳達理解內容所需的資訊，不需要描述它只是圖片。', ['正確。替代文字應讓無法看見圖表的人取得主要資訊。', '檔名通常無法說明圖片資訊，也不是替代文字目的。', '只說明媒體形式，沒有傳達圖表內容。']),
    question('H09-Q002', '網站用一張純裝飾分隔線圖片作為視覺效果，圖片不提供額外資訊。alt 應如何設定？', '<img src="divider.png" alt="">', ['alt="分隔線圖片"', 'alt=""', '移除 alt 屬性'], 1, '純裝飾圖片應使用空 alt，讓輔助科技略過不必要內容；仍保留 alt 屬性。', ['這會讓螢幕閱讀器多唸出無資訊的裝飾描述。', '正確。空 alt 表示圖片是裝飾用途。', '省略 alt 可能導致輔助科技改唸檔案路徑等內容。']),
    question('H09-Q003', '要在文章中加入有意義的「校園平面圖」，哪段標記同時正確指定圖片檔案和替代文字？', '<img src="campus-map.png" alt="校園平面圖，標示圖書館與行政大樓位置">', ['<img href="campus-map.png" alt="校園平面圖">', '<img src="campus-map.png" alt="校園平面圖，標示圖書館與行政大樓位置">', '<img src="campus-map.png">'], 1, 'src 指向圖片，alt 以精簡文字傳達有意義的圖片內容。', ['img 使用 src，不使用 href 載入圖片。', '正確。資源位置和資訊性替代文字都已提供。', '這張圖提供位置資訊，缺少 alt 會讓部分使用者無法取得內容。']),
    question('H09-Q004', '一段教學錄音要能讓使用者自行播放、暫停和調整音量。哪段標記最合適？', '<audio controls src="lesson.mp3"></audio>', ['<audio src="lesson.mp3"></audio>', '<audio controls src="lesson.mp3"></audio>', '<video src="lesson.mp3"></video>'], 1, 'audio 的 controls 屬性會提供瀏覽器原生播放控制介面。', ['沒有 controls 時，使用者未必有可操作的播放介面。', '正確。audio 播放聲音，controls 提供操作介面。', '純音訊資源應使用 audio 元素。']),
    question('H09-Q005', '一張照片展示頁面上已清楚說明的同一項活動，且不需要從圖片取得額外資訊。哪個 alt 判斷較恰當？', null, ['照抄整段文章作為 alt', '使用空 alt，避免重複唸出相同資訊', '將 alt 寫成 photo.jpg'], 1, '若圖片只是重複鄰近文字的裝飾，空 alt 可避免重複資訊；若圖片另有重要內容，才需描述其資訊。', ['替代文字應簡潔，避免重複頁面已有的完整內容。', '正確。題目已說明圖片沒有額外資訊。', '檔名無法替代圖片的資訊內容。']),
  ],
  H10: [
    question('H10-Q001', '部落格文章要有標題、作者、正文和發布日期。哪種內容順序最容易讓讀者理解？', null, ['先放文章正文，再把標題當成頁尾', '用 h1 作文章標題，接著放作者與日期，再放正文段落', '把所有內容都放在一個空的 div，且不標示標題'], 1, '文章頁應以標題建立清楚層級，再提供作者、日期和正文等內容。', ['標題應能引導讀者理解正文，通常不放在正文之後當頁尾。', '正確。標題和相關資訊先呈現，再接正文，結構清楚。', 'div 本身沒有標題或文章內容的語意，需使用合適元素。']),
    question('H10-Q002', '頁面需要同時放文章主標題和兩個章節標題。哪個標題層級較合理？', null, ['文章 h1，兩個章節各用 h2', '文章 h3，章節標題用 h1', '全部都用 h1，讓字體大小一致'], 0, '標題元素用來表達內容層級，文章主標題之下的章節通常用 h2。', ['正確。h1 表示頁面主題，h2 表示其下章節。', '層級順序倒置，會使內容大綱難以理解。', '標題層級應反映結構，不應只為了外觀選擇。']),
    question('H10-Q003', '以下哪個片段用 figure 和 figcaption 把圖片與圖說關聯起來？', '<figure><img src="garden.jpg" alt="陽台上的香草盆栽"><figcaption>春季種植的香草</figcaption></figure>', ['<div><img src="garden.jpg"><p>春季種植的香草</p></div>', '<figure><img src="garden.jpg" alt="陽台上的香草盆栽"><figcaption>春季種植的香草</figcaption></figure>', '<figcaption><figure><p>春季種植的香草</p></figure></figcaption>'], 1, 'figure 可包住獨立的圖片內容，figcaption 提供與該 figure 關聯的說明。', ['這段使用一般容器，沒有用 figure/figcaption 表達圖片與圖說的關係。', '正確。圖說位於其所描述的 figure 內。', 'figcaption 應作為 figure 的圖說內容，這個巢狀方向不正確。']),
    question('H10-Q004', '文章中「準備材料」和「操作步驟」是兩個有標題的主題段落。哪個標記較適合表示各主題區塊？', null, ['每個主題使用帶有標題的 section', '每行文字使用 main', '每個主題都用 nav，因為讀者會閱讀它們'], 0, 'section 適合用來表示有共同主題且通常帶有標題的內容區塊。', ['正確。兩個主題段落各自有標題，可以用 section 分組。', 'main 用於頁面主要內容區域，不應為每行文字建立。', 'nav 表示主要導覽連結區，不是一般文章內容。']),
    question('H10-Q005', '檢查文章頁時，標題、日期、圖片和正文都出現了，但讀屏使用者不容易分辨文章範圍。哪個改法最直接？', null, ['把文章主體包在 article，並用標題等元素標示結構', '把所有內容改成 span', '用 br 取代文章標題和段落'], 0, 'article 可表示一篇可獨立閱讀或重用的內容；標題和段落則進一步呈現內部層級。', ['正確。語意結構能幫助使用者辨認這是一篇獨立文章。', 'span 是一般行內容器，不能提供文章結構語意。', 'br 只表示換行，無法取代標題與段落。']),
  ],
  H11: [
    question('H11-Q001', '一段句子中的產品名稱需要包起來，且文字仍留在同一行。沒有更合適的語意元素時，應選哪個容器？', null, ['span', 'div', 'main'], 0, 'span 是一般行內容器，適合包住行內的一小段內容。', ['正確。span 可包住句子內的片段。', 'div 是一般區塊容器，通常用於較大的區域。', 'main 有主要內容區域的語意，不能拿來當文字裝飾容器。']),
    question('H11-Q002', '比較 `<div>` 和 `<span>` 時，哪個說法正確？', null, ['兩者都會自動建立導覽區', 'div 是一般區塊容器，span 是一般行內容器', 'span 用來建立表格資料列'], 1, 'div 和 span 都是沒有特定內容語意的一般容器，常見差異是區塊與行內用途。', ['它們不會自動代表導覽區。', '正確。使用前仍應先確認沒有更適合的語意元素。', '表格資料列使用 tr。']),
    question('H11-Q003', '以下標記希望只包住句子中的「限時優惠」文字，不把整個段落變成一個區塊。哪個寫法符合用途？', '<p>本週<span>限時優惠</span>，歡迎參加。</p>', ['<p>本週<div>限時優惠</div>，歡迎參加。</p>', '<p>本週<span>限時優惠</span>，歡迎參加。</p>', '<p><main>本週限時優惠，歡迎參加。</main></p>'], 1, 'span 適合包住行內文字片段，且段落本身仍作為 p 元素。', ['div 是區塊容器，不適合放在 p 的文字內容中。', '正確。span 包住局部文字而不改變段落整體結構。', 'main 表示頁面主要內容，且不能作為 p 的行內內容。']),
    question('H11-Q004', '以下程式碼把 div 放進 p 中，導致段落結構不合適。哪種修正最符合這個小片段的用途？', '<p>版本：<div>2.0</div></p>', ['改用 span 包住 2.0', '把 p 改成 nav', '在 div 前後加更多 br'], 0, '這裡只是段落中的文字片段，改用 span 才符合行內內容用途。', ['正確。`<p>版本：<span>2.0</span></p>` 保留一個有效的段落結構。', 'nav 是導覽連結區，不適用於版本文字。', 'br 只處理換行，無法修正區塊元素置於 p 中的問題。']),
    question('H11-Q005', '版面需要一個包住多張課程卡片的通用區塊。尚未有更具體的語意需求時，哪個容器較合適？', null, ['span', 'div', 'label'], 1, 'div 可作為一般區塊容器；若卡片具有文章或清單等明確用途，應優先選擇對應語意元素。', ['span 通常用來包住行內內容。', '正確。多個卡片組成較大的區塊時可用 div。', 'label 用於提供表單控制項標籤。']),
  ],
  H12: [
    question('H12-Q001', '網站頁面有一組連往「課程、作品、聯絡」頁面的主要連結。哪個元素最適合包住這組導覽？', null, ['<nav>', '<article>', '<footer>'], 0, 'nav 表示包含主要導覽連結的區域。', ['正確。這組連結負責網站主要導覽。', 'article 表示可獨立閱讀的內容作品。', 'footer 表示頁面或區塊的頁尾資訊。']),
    question('H12-Q002', '哪個情境最適合使用 article，而不是 section？', null, ['一篇可獨立分享的使用者評論', '一個有標題的「安裝方式」章節', '網站頂端的主要導覽連結'], 0, 'article 適合可獨立閱讀、分享或重用的完整內容，例如一則評論。', ['正確。評論本身是一則可獨立閱讀的內容。', '有標題的主題章節通常使用 section。', '主要導覽連結區適合使用 nav。']),
    question('H12-Q003', '下列程式碼中，哪個元素代表頁面主要內容區域？', '<header><h1>課程網站</h1></header><nav><a href="/courses">課程</a></nav><main><h2>本週課程</h2><p>學習 HTML。</p></main><footer>聯絡我們</footer>', ['nav', 'main', 'footer'], 1, 'main 表示文件的主要內容，導覽連結使用 nav，頁尾資訊使用 footer。', ['nav 表示導覽連結區，不是主要內容本身。', '正確。h2 和課程介紹位於 main，代表頁面主內容。', 'footer 是頁尾區域，通常放聯絡或版權資訊。']),
    question('H12-Q004', '頁面有「課程介紹」與「常見問題」兩個有標題的主題區塊，兩者都屬於同一篇頁面內容。哪種結構合理？', null, ['各主題用 section，並為區塊提供標題', '每個主題都用 nav', '把兩個主題都放進同一個 h1 元素'], 0, 'section 適合表示同一文件中有主題且通常有標題的內容區塊。', ['正確。兩個區塊有各自主題與標題，使用 section 清楚分組。', 'nav 專門表示主要導覽連結區。', 'h1 是標題，不是容納多個主題內容的區域容器。']),
    question('H12-Q005', '作者在每個內容區塊都用了 section，但其中一個區塊其實是一則可獨立發布的公告。最合適的語意調整是什麼？', null, ['把公告區改為 article，保留其內部標題和內容', '把公告區改為 nav，即使裡面沒有連結', '把公告區改為 span'], 0, '若內容可作為獨立作品發布或重用，article 比一般主題 section 更能表達其獨立性。', ['正確。公告本身可獨立閱讀，符合 article 的語意。', '沒有導覽連結時，nav 不符合用途。', 'span 是一般行內容器，無法代表獨立公告。']),
  ],
  H13: [
    question('H13-Q001', '一份課程時段表有列與欄資料，哪個元素用來建立每一列？', null, ['tr', 'td', 'caption'], 0, 'tr 表示表格中的一列，儲存格則使用 th 或 td。', ['正確。每一列以 tr 表示。', 'td 是一般資料儲存格，不是整列。', 'caption 是表格標題或摘要。']),
    question('H13-Q002', '「姓名」和「完成狀態」是表格欄標題。哪個元素最適合標記它們？', null, ['td', 'th', 'tbody'], 1, 'th 表示標題儲存格，能表達它與相關資料列或欄的關係。', ['td 表示一般資料儲存格。', '正確。姓名和完成狀態是欄標題，應用 th。', 'tbody 用來分組表格正文列。']),
    question('H13-Q003', '以下哪段程式碼建立含欄標題和一筆資料的基本表格？', '<table><thead><tr><th scope="col">姓名</th></tr></thead><tbody><tr><td>小林</td></tr></tbody></table>', ['<table><tr><td>姓名</td></tr><tr><th>小林</th></tr></table>', '<table><thead><tr><th scope="col">姓名</th></tr></thead><tbody><tr><td>小林</td></tr></tbody></table>', '<table><thead><td>姓名</td></thead><tbody><th>小林</th></tbody></table>'], 1, '表格列使用 tr，欄標題使用 th，資料使用 td；thead 和 tbody 可分組標題列與資料列。', ['標題與資料儲存格角色反了。', '正確。標題和資料列及其儲存格用途清楚。', 'thead 和 tbody 中仍需使用 tr 包含 th 或 td。']),
    question('H13-Q004', '表格第一列的「月份」是欄標題。要明確指出它描述整欄，th 上應設哪個屬性值？', '<th scope="col">月份</th>', ['scope="row"', 'scope="col"', 'alt="col"'], 1, 'scope="col" 表示這個標題儲存格對應其下方的欄資料。', ['row 表示標題對應同一列。', '正確。月份是欄標題。', 'alt 不是 th 用來表明標題關係的屬性。']),
    question('H13-Q005', '一張價格比較表沒有文字說明，讀者不容易知道表格用途。哪個元素能提供表格標題或摘要？', null, ['caption', 'label', 'figcaption'], 0, 'caption 用於提供 table 的標題或簡要說明。', ['正確。caption 是表格本身的標題或摘要。', 'label 用於表單控制項。', 'figcaption 是 figure 的圖說，不是 table 的標題元素。']),
  ],
  H14: [
    question('H14-Q001', '文章主標題之下有兩個同層級章節。哪種標題結構較能讓讀者理解大綱？', null, ['主標題用 h1，兩個章節各用 h2', '主標題用 h3，章節用 h1', '全部標題用 p，再靠文字大小區分'], 0, 'h1 到 h6 表達標題層級，章節應位於主標題之下的合適層級。', ['正確。兩個同層級章節都用 h2。', '層級由子到父顛倒，閱讀大綱會混亂。', 'p 是段落，視覺大小不會取代標題語意。']),
    question('H14-Q002', '一張照片是文章中唯一展示的「紅色腳踏車」，且正文沒提到車子的顏色。較有用的 alt 是哪一個？', null, ['alt="圖片"', 'alt="紅色腳踏車停在樹下"', 'alt="photo_0081.jpg"'], 1, '替代文字應簡潔描述圖片中與理解內容相關的資訊。', ['這只說媒體種類，沒有描述圖片內容。', '正確。它提供可理解的圖片資訊。', '檔案名稱通常不能說明圖片內容。']),
    question('H14-Q003', '表格首列的「星期一」到「星期五」是欄標題。哪段標記較清楚表達每個標題對應整欄？', '<th scope="col">星期一</th>', ['<td>星期一</td>', '<th scope="row">星期一</th>', '<th scope="col">星期一</th>'], 2, 'th 標記標題儲存格，scope="col" 表示該標題關聯到欄。', ['td 是資料儲存格，不會表達標題角色。', 'row 表示對應資料列，這裡應標示欄。', '正確。它同時標明標題儲存格和欄的關係。']),
    question('H14-Q004', '圖片只是裝飾背景，旁邊的文字已完整提供需要的資訊。如何避免螢幕閱讀器重複唸出無用內容？', '<img src="decoration.png" alt="">', ['省略 img 的 alt', '設定 alt=""', 'alt 寫成「漂亮裝飾圖片」'], 1, '空 alt 表示圖片是裝飾用途，可讓輔助科技略過；圖片仍保留 alt 屬性。', ['省略 alt 可能令輔助科技唸出不合適的替代內容。', '正確。空 alt 讓裝飾圖片不干擾閱讀。', '這段描述沒有必要資訊，仍會造成額外朗讀。']),
    question('H14-Q005', '讀者反映內容大綱跳躍，而且表格欄位關係難以辨認。哪項修改同時對應這兩個無障礙問題？', null, ['依內容層級安排標題，並用 th 與 scope 標示表頭關係', '將所有標題改用粗體 span，表格全部用 div', '只調整字色，不更動標記'], 0, '標題層級提供可導覽的大綱，th 與 scope 協助識別表格標題和資料的關聯。', ['正確。兩項修改分別改善大綱和表格關係資訊。', '這會移除原本可用的標題與表格語意。', '顏色改變不能補足結構資訊或表頭關係。']),
  ],
  H15: [
    question('H15-Q001', '以下哪一組元素各自表示主要內容、主要導覽和頁尾資訊？', null, ['main、nav、footer', 'div、span、br', 'title、meta、link'], 0, 'main、nav、footer 分別表示主要內容、導覽連結區和頁尾資訊。', ['正確。三者語意與所述用途相符。', '這些是一般容器或文字、換行元素，不能表達三種區域用途。', '這些通常用於文件中繼資料或外部資源，不是頁面可見區域結構。']),
    question('H15-Q002', '「服務條款」是完整且可獨立閱讀的內容頁，主要內容區應如何標記？', null, ['以 main 包住頁面主內容，並以 article 表示可獨立閱讀的條款內容', '把整頁只放進 nav', '用一個 h1 包住所有段落'], 0, 'main 表示頁面主要內容，article 可表示獨立完整的內容作品。', ['正確。兩個元素表達不同層次且相容的用途。', 'nav 只應用於主要導覽連結。', '標題不能作為段落內容容器。']),
    question('H15-Q003', '下列程式碼中，網站主要導覽和頁面主要內容分別是哪個元素？', '<body><header><nav><a href="/home">首頁</a></nav></header><main><h1>課程介紹</h1><p>學習 HTML。</p></main><footer>聯絡資訊</footer></body>', ['nav 與 main', 'header 與 footer', 'a 與 p'], 0, 'nav 包住主要導覽連結；main 包住頁面主要內容。', ['正確。這兩個元素正好承擔題目問的角色。', 'header 和 footer 是頁面區域，但不是導覽與主要內容兩者。', 'a 和 p 是內容元素，不代表兩個頁面區域。']),
    question('H15-Q004', '一份頁面把主導覽放在 footer 中，並把版權資訊包在 nav。哪項調整能讓區域語意更符合內容？', null, ['導覽連結放入 nav，版權資訊留在 footer', '把版權文字改成 h1', '把 nav 改成 img'], 0, 'nav 表示導覽區，footer 表示頁面或區塊的頁尾資訊。', ['正確。元素應依內容用途選擇。', 'h1 是頁面主標題，不適合當版權資訊標籤。', 'img 用來嵌入圖片，不代表導覽區。']),
    question('H15-Q005', '某頁面包含一篇可獨立分享的公告，公告內還有「時間」和「地點」兩個主題段落。哪個結構最清楚？', null, ['article 包住公告，內含各自帶標題的 section', 'nav 包住公告，內含兩個 footer', '只用多個 br 分隔所有文字'], 0, 'article 表示完整獨立內容，section 分組其內不同主題段落。', ['正確。外層代表公告本身，內層代表公告中的主題區塊。', '沒有導覽連結時 nav 不合適，footer 也不代表一般主題。', 'br 只表示換行，無法呈現公告與段落層級。']),
  ],
  H16: [
    question('H16-Q001', '表單的 action 屬性主要指定什麼？', null, ['提交資料的目的地', '表單標籤顯示的文字', '輸入欄位的資料型態'], 0, 'action 指定表單提交時要送往的 URL。', ['正確。action 指向表單資料的提交目的地。', '欄位標籤通常由 label 元素提供。', '資料型態由 input 的 type 等屬性指定。']),
    question('H16-Q002', '表單需要把較長的文字輸入內容傳送到 /feedback，並採用 POST。哪段 form 屬性符合要求？', null, ['<form action="/feedback" method="post">', '<form href="/feedback" type="post">', '<form name="/feedback" method="get">'], 0, 'action 指定提交 URL，method="post" 指定 POST 提交方式。', ['正確。兩個屬性分別符合目的地和提交方式。', 'form 沒有以 href 設定提交目的地，type 也不是 method。', 'name 不是 action；method 也與要求的 POST 不符。']),
    question('H16-Q003', '以下表單提交後，伺服器會用哪個名稱接收文字欄位的值？', '<form action="/search" method="get"><input type="text" name="keyword"></form>', ['text', 'keyword', '/search'], 1, '欄位的 name="keyword" 會成為提交資料中的欄位名稱。', ['text 是 input 的 type 值，表示欄位種類。', '正確。伺服器以 keyword 作為此欄位的名稱。', '/search 是表單提交目的地，不是欄位名稱。']),
    question('H16-Q004', '一個 form 裡有多個 input，但提交時某欄位資料沒有送出。以下哪項最應先檢查？', null, ['該欄位是否設定 name', 'form 是否有背景顏色', '欄位文字是否使用 h2'], 0, '表單控制項需要 name 才能以欄位名稱參與表單資料提交。', ['正確。缺少 name 是欄位未包含在提交資料中的常見原因。', '背景顏色不決定表單資料是否提交。', '欄位說明應使用 label 等合適標記，不是用 h2 代替。']),
    question('H16-Q005', '搜尋表單需將關鍵字送至 /search。哪段結構同時建立表單目的地並命名輸入欄位？', '<form action="/search" method="get"><label for="q">關鍵字</label><input id="q" name="q" type="text"><button type="submit">搜尋</button></form>', ['<form action="/search" method="get"><label for="q">關鍵字</label><input id="q" name="q" type="text"><button type="submit">搜尋</button></form>', '<form href="/search"><input id="q" type="text"></form>', '<input name="q"><button action="/search">搜尋</button>'], 0, 'form 的 action 指定提交位置，input 的 name 提供欄位名稱，label 透過 for/id 關聯欄位。', ['正確。表單目的地、輸入欄位名稱與標籤關係皆已設定。', 'href 不是 form 的提交屬性，而且欄位沒有 name。', 'action 應設在 form 上，button 沒有這種提交目的地用途。']),
  ],
  H17: [
    question('H17-Q001', '要讓使用者輸入電子郵件地址，並取得瀏覽器對 email 格式的基本檢查，應選哪種 input？', null, ['<input type="email">', '<input type="text">', '<input type="password">'], 0, 'type="email" 表達欄位資料用途，並啟用瀏覽器原生 email 格式檢查。', ['正確。email 型別最符合資料用途。', 'text 是一般文字欄位，沒有 email 原生格式檢查。', 'password 用於遮蔽輸入內容，不適合 email 欄位。']),
    question('H17-Q002', '登入頁的密碼欄位不應直接顯示輸入字元。哪個 input 型別符合需求？', null, ['number', 'password', 'email'], 1, 'type="password" 會以遮蔽方式呈現輸入內容。', ['number 適合數字輸入，且不負責密碼遮蔽。', '正確。password 欄位會遮蔽輸入內容。', 'email 用於電子郵件地址。']),
    question('H17-Q003', '以下程式碼中，哪個欄位型別較適合輸入年齡？', '<label for="age">年齡</label><input id="age" name="age" type="number" min="0">', ['type="email"', 'type="password"', 'type="number"'], 2, '年齡是數值資料，number 比 email 或 password 更合適，且可設定 min 等限制。', ['email 用於電子郵件地址。', 'password 用於遮蔽輸入內容。', '正確。number 適合數值欄位。']),
    question('H17-Q004', '欄位需要輸入一般姓名文字。哪個設定最符合用途？', null, ['type="text"', 'type="number"', 'type="email"'], 0, '一般姓名文字應使用文字欄位；email 和 number 分別有特定資料用途。', ['正確。姓名是一般文字資料。', 'number 適合數值，不適合一般姓名。', 'email 適合電子郵件地址，不適合一般姓名。']),
    question('H17-Q005', '表單設計者把電話號碼設成 type="number"，結果使用者無法輸入前導 0。若要保留號碼原樣，較合適的方向是什麼？', null, ['使用 type="text"，再視需求以其他驗證規則檢查格式', '改用 type="password"', '把欄位改成 type="email"'], 0, '電話號碼通常是識別字串，不是要計算的數量；文字欄位可保留前導零。', ['正確。文字欄位可保留號碼字元格式與前導零。', 'password 會遮蔽內容，與電話欄位用途不符。', 'email 型別只適用於電子郵件地址。']),
  ],
  H18: [
    question('H18-Q001', '同一題只能選一個答案，且答案有「是、否、不確定」。哪種控制項最合適？', null, ['同一組 radio', '三個彼此獨立的 checkbox', 'textarea'], 0, '單選題應使用同一 name 的 radio 群組，使用者只能選一項。', ['正確。radio 群組適合互斥的單一選擇。', 'checkbox 允許多個選項同時勾選。', 'textarea 用於多行文字輸入。']),
    question('H18-Q002', '表單要讓使用者勾選所有感興趣的主題，可選多項。哪種控制項較合適？', null, ['checkbox', 'radio', 'password input'], 0, 'checkbox 適合可獨立選取、可同時選多項的選項。', ['正確。使用者可勾選多個主題。', '同一組 radio 通常只能選一項。', 'password input 用於遮蔽密碼文字。']),
    question('H18-Q003', '下列哪段標記能把「電子郵件」文字標籤與輸入欄位正確關聯？', '<label for="email">電子郵件</label><input id="email" name="email" type="email">', ['<label>電子郵件</label><input name="email" type="email">', '<label for="email">電子郵件</label><input id="email" name="email" type="email">', '<label href="email">電子郵件</label><input id="email">'], 1, 'label 的 for 值應與控制項的 id 相同，才能建立明確關聯。', ['缺少 for/id 配對，label 不會明確關聯到該欄位。', '正確。for="email" 對應 input 的 id="email"。', 'label 使用 for，不是 href，且應與 id 相同。']),
    question('H18-Q004', '使用者需要輸入一段較長的意見，並希望能在多行編輯。應使用哪個元素？', null, ['textarea', 'select', 'button'], 0, 'textarea 是可輸入多行文字的表單控制項。', ['正確。較長的意見適合多行文字區。', 'select 用於從選項清單中選擇。', 'button 用於觸發操作或提交表單。']),
    question('H18-Q005', '使用者需要從「初階、中階、進階」中選一個課程程度。以下哪種設計合理？', '<label for="level">課程程度</label><select id="level" name="level"><option value="beginner">初階</option><option value="middle">中階</option><option value="advanced">進階</option></select>', ['用 select 建立選項清單並以 label 關聯', '用 textarea 要求使用者自行輸入任意文字', '用多個 checkbox 並允許同時選取'], 0, '固定選項中擇一可用 select，label 與 id 配對提供欄位名稱。', ['正確。select 符合固定選項單選需求，且標籤有關聯。', '自由輸入會令資料格式不一致，也不是選單控制項。', '題目要求選一項，checkbox 允許多選。']),
  ],
  H19: [
    question('H19-Q001', '欄位必須填寫才可提交。哪個 HTML 屬性可要求使用者輸入內容？', null, ['required', 'maxlength', 'placeholder'], 0, 'required 讓瀏覽器將欄位視為必填。', ['正確。required 是必填限制。', 'maxlength 限制文字長度上限，不會要求欄位必填。', 'placeholder 是提示文字，不是必填驗證。']),
    question('H19-Q002', '使用者名稱至少要有 4 個字元。對文字欄位哪個屬性較直接？', null, ['minlength="4"', 'maxlength="4"', 'required="4"'], 0, 'minlength 設定文字輸入的最小長度。', ['正確。minlength="4" 設定至少四個字元。', 'maxlength 限制最多字元數。', 'required 是布林屬性，不用數字表示字元長度。']),
    question('H19-Q003', '下列欄位要求必填，輸入內容至少 4 個字元，最多 12 個字元。哪段設定符合條件？', '<input type="text" name="username" required minlength="4" maxlength="12">', ['<input type="text" name="username" minlength="12" maxlength="4">', '<input type="text" name="username" required minlength="4" maxlength="12">', '<input type="text" name="username" placeholder="4-12" required>'], 1, 'required 要求必填，minlength 設下限 4，maxlength 設上限 12。', ['上下限顛倒了，而且沒有設定必填。', '正確。必填及長度上下限均符合題目。', 'placeholder 只顯示提示，不會驗證長度。']),
    question('H19-Q004', '某輸入欄位加上 placeholder="請輸入姓名"，但空白時仍可提交。原因最可能是什麼？', null, ['placeholder 只提供提示，需另加 required 才能要求必填', 'placeholder 會自動設定 minlength', '瀏覽器不支援文字輸入欄位'], 0, 'placeholder 是輸入提示，不負責必填驗證；required 才表示欄位必填。', ['正確。若空白不可提交，需加上 required。', 'placeholder 不會設定最小長度。', '一般文字 input 是常見 HTML 控制項，瀏覽器支援。']),
    question('H19-Q005', '欄位需接受 6 位數字驗證碼。哪個設定最接近需求？', '<input type="text" name="code" inputmode="numeric" pattern="[0-9]{6}" required>', ['<input type="text" name="code" pattern="[0-9]{6}" required>', '<input type="text" name="code" minlength="6" required>', '<input type="number" name="code" maxlength="6" required>'], 0, 'pattern 可用正規表示式限制字串格式；[0-9]{6} 表示剛好六位數字。', ['正確。pattern 明確限制為六位數字，required 要求必填。', '只限制長度，不能確保內容全是數字。', 'number 不適合固定格式字串，且 maxlength 對 number 不適用。']),
  ],
  H20: [
    question('H20-Q001', '個人介紹頁要有頁面主標題、一段自我介紹和聯絡表單。哪種文件結構最合理？', null, ['以 main 包住主要內容，使用 h1、p 和 form 表達各自內容', '把所有內容放在 title 元素', '只用 br 和文字，不標示內容角色'], 0, 'main 表示主要內容，h1 表達主標題，p 是段落，form 表示表單。', ['正確。每個元素都對應適當內容角色。', 'title 是文件中繼資料，用於文件標題，不承載頁面正文。', 'br 只表示換行，無法表達標題、段落或表單語意。']),
    question('H20-Q002', '聯絡表單需收集姓名和電子郵件。哪項做法對欄位種類和標籤關聯都正確？', null, ['姓名用 text、電子郵件用 email，各以 for/id 配對 label', '兩欄都用 password，且不需 label', '兩欄都用 button'], 0, '姓名使用一般文字，電子郵件使用 email 型別；for/id 配對可將標籤連到欄位。', ['正確。欄位型別和標籤關聯都符合用途。', 'password 會遮蔽文字，不符合欄位用途；label 也有助辨認欄位。', 'button 是操作按鈕，不是文字輸入欄位。']),
    question('H20-Q003', '以下完整片段中，哪個元素提供可見的頁面主標題，哪個元素包住聯絡資訊？', '<main><h1>王小明的作品集</h1><p>前端學習者</p><section><h2>聯絡我</h2><p>歡迎來信。</p></section></main>', ['title 與 footer', 'h1 與 section', 'p 與 nav'], 1, 'h1 是頁面主標題；section 將有標題的聯絡主題內容分組。', ['title 是文件中繼資料，不在此片段中；footer 表示頁尾。', '正確。兩者分別符合主標題和主題區塊用途。', 'p 表示段落，nav 表示導覽連結區。']),
    question('H20-Q004', '聯絡頁在送出前要確認 email 格式且姓名不可空白。應如何設定欄位？', null, ['email 欄位用 type="email"，姓名欄位加 required', '兩欄都用 type="text"，只加 placeholder', '用 h2 取代兩個輸入欄位'], 0, 'email 型別提供基本 email 格式檢查，required 可要求姓名欄位必填。', ['正確。兩個欄位都套用符合需求的原生驗證。', 'placeholder 是提示，不提供 email 格式檢查，也不強制填寫。', 'h2 是標題元素，不是表單輸入控制項。']),
    question('H20-Q005', '檢查一個個人介紹與聯絡頁，視覺上看得到內容，但標題、表單和欄位關係不明確。哪個修正最完整？', '<main><h1>個人介紹</h1><p>我是前端學習者。</p><form action="/contact" method="post"><label for="email">電子郵件</label><input id="email" name="email" type="email" required><button type="submit">送出</button></form></main>', ['補上正確標題層級，並以 form、label、input 和 button 建立有關聯的表單', '只用 CSS 加大文字，保留沒有 label 的欄位', '把所有標記替換成 div'], 0, '語意標題提供內容大綱；表單元素、label/id 關聯、欄位名稱和提交按鈕共同形成可理解的聯絡表單。', ['正確。結構與表單欄位關係皆有明確標記。', '外觀調整不能補上欄位標籤語意或關聯。', 'div 沒有標題、表單或控制項的專屬語意。']),
  ],
};

export const htmlQuestionRevisions = nodes;
