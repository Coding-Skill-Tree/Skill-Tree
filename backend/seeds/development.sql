-- Remove only the previous generated demo rows when no attempt snapshot uses them.
-- The attempt-question foreign key protects any fixture that has already been used.
DELETE FROM questions AS q
WHERE q.skill_id = 'H01'
  AND q.is_demo = true
  AND q.prompt LIKE '[展示資料] HTML 示範題 %'
  AND NOT EXISTS (
    SELECT 1 FROM quiz_attempt_questions AS aq WHERE aq.question_id = q.id
  );

INSERT INTO questions (skill_id, prompt, choices, correct_choice, answer_mode, correct_choices, choice_explanations, explanation, is_demo) VALUES
  ('H01', '[測試展示題] HTML-01：`<main>` 最適合用來標示什麼？',
   '["頁面的主要內容","網站的版權資訊","所有導覽連結"]'::jsonb, 0, 'single', '[0]'::jsonb,
   '["正確；main 用來標示頁面的主要內容。","版權資訊通常放在頁尾等補充區域。","導覽連結適合放在 nav 元素中。"]'::jsonb,
   '`<main>` 標示頁面主要內容；同一頁通常只放一個可見的 `<main>`。', true),
  ('H01', '[測試展示題] HTML-02：點擊後要執行「送出表單」動作，優先使用哪個元素？',
   '["`<a href=\"#\">`","`<button type=\"submit\">`","`<span>`"]'::jsonb, 1, 'single', '[1]'::jsonb,
   '["連結用於前往資源，不應代替表單送出動作。","正確；submit button 會送出所在表單。","span 是一般行內容容器，沒有送出表單的語意。"]'::jsonb,
   '送出表單是動作，使用 submit button 能保留表單語意與鍵盤操作。', true),
  ('H01', '[測試展示題] HTML-03：如何讓表單標籤和輸入欄位建立明確關聯？',
   '["把 placeholder 設成欄位名稱","讓 label 的 for 等於 input 的 id","只在欄位旁放一段文字"]'::jsonb, 1, 'single', '[1]'::jsonb,
   '["placeholder 不能取代欄位的可見標籤。","正確；label 的 for 要對應 input 的 id。","相鄰文字本身不會建立程式可辨識的關聯。"]'::jsonb,
   'label 的 for 屬性應與對應 input 的 id 相同，點擊標籤也能聚焦欄位。', true),
  ('H01', '[測試展示題] HTML-04：資訊性圖片的 alt 文字應該怎麼寫？',
   '["重複寫「圖片」","留空並把說明放在檔名","簡潔描述圖片傳達的資訊"]'::jsonb, 2, 'single', '[2]'::jsonb,
   '["只說圖片類型無法傳達圖片中的重要資訊。","檔名不會自動成為替代文字；資訊性圖片不應留空。","正確；alt 應傳達圖片對理解內容有用的資訊。"]'::jsonb,
   '資訊性圖片的替代文字應傳達必要內容；純裝飾圖片才通常使用空 alt。', true),
  ('H01', '[測試展示題] HTML-05：頁面標題層級最適合依什麼原則安排？',
   '["只依字體大小選 h1 到 h6","每一段都從 h1 開始","依內容階層安排，讓子標題隸屬於上層標題"]'::jsonb, 2, 'single', '[2]'::jsonb,
   '["標題元素要反映文件結構，字體大小可用 CSS 調整。","反覆使用 h1 會破壞標題階層，不適合作為預設做法。","正確；子標題應反映內容與上層標題的關係。"]'::jsonb,
   '標題元素應反映文件大綱；視覺大小再由 CSS 調整。', true),
  ('H01', '[測試展示題] HTML-06：哪個欄位型別能表達電子郵件輸入並提供基本瀏覽器檢查？',
   '["`type=\"text\"`","`type=\"email\"`","`type=\"image\"`"]'::jsonb, 1, 'single', '[1]'::jsonb,
   '["text 沒有電子郵件欄位的語意或格式提示。","正確；email 型別提供用途語意和基本格式檢查。","image 用來建立圖片按鈕，不是輸入電子郵件的型別。"]'::jsonb,
   '`type="email"` 能表達欄位用途並觸發瀏覽器的基本格式檢查；伺服器仍須驗證。', true),
  ('H01', '[測試展示題] HTML-07：一組連往網站主要區域的導覽連結應放在哪個語意元素？',
   '["`<nav>`","`<footer>`","`<strong>`"]'::jsonb, 0, 'single', '[0]'::jsonb,
   '["正確；nav 表示重要的導覽區塊。","footer 通常標示頁面或區段的頁尾。","strong 表示文字重要性，不是導覽容器。"]'::jsonb,
   '`<nav>` 用來標記重要的導覽區塊，協助理解頁面結構。', true),
  ('H01', '[測試展示題] HTML-08：表格中的欄位標題應優先使用哪個元素？',
   '["`<caption>`","`<td>`","`<th scope=\"col\">`"]'::jsonb, 2, 'single', '[2]'::jsonb,
   '["caption 描述整張表，不是個別欄位標題。","td 用來放一般資料儲存格。","正確；th 表示標題儲存格，scope 可描述欄位方向。"]'::jsonb,
   '`<th>` 表示標題儲存格，scope 可說明它是欄或列的標題；caption 則描述整張表。', true)
ON CONFLICT (skill_id, prompt) DO UPDATE SET
  choices = EXCLUDED.choices,
  correct_choice = EXCLUDED.correct_choice,
  answer_mode = EXCLUDED.answer_mode,
  correct_choices = EXCLUDED.correct_choices,
  choice_explanations = EXCLUDED.choice_explanations,
  explanation = EXCLUDED.explanation,
  active = true,
  is_demo = true,
  updated_at = now();
