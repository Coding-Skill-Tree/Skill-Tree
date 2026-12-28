-- Replace overly weak GitHub review and Pages distractors with realistic workflow mistakes.
BEGIN;

UPDATE questions
SET choices = jsonb_set(
      jsonb_set(choices, '{1}', to_jsonb('只看 Commits 清單，確認作者有提交後就批准，不逐項比對程式差異。'::text)),
      '{2}', to_jsonb('只在本機開啟搜尋頁確認畫面能顯示，不檢查 PR 同時修改的共用元件與路由。'::text)),
    choice_explanations = jsonb_set(
      jsonb_set(choice_explanations, '{1}', to_jsonb('提交紀錄能顯示變更歷程，卻不能取代 Files changed 對實際程式與需求的核對。'::text)),
      '{2}', to_jsonb('本機畫面只涵蓋單一情境，無法確認共用元件、路由等其他變更是否符合需求。'::text)),
    updated_at = now()
WHERE question_bank_code = 'G19-Q006'
  AND choices->>1 = '只看 PR 標題，標題符合就直接批准。'
  AND choices->>2 = '先看作者最近的其他 PR，再推測這次改了什麼。';

UPDATE questions
SET choices = jsonb_set(choices, '{2}', to_jsonb('建議把錯誤訊息放進 placeholder，驗證失敗時不必另外呈現錯誤狀態。'::text)),
    choice_explanations = jsonb_set(choice_explanations, '{2}', to_jsonb('placeholder 是輸入提示，驗證失敗後仍需提供可辨認的錯誤回饋，不能用它取代錯誤狀態。'::text)),
    updated_at = now()
WHERE question_bank_code = 'G19-Q008'
  AND choices->>2 = '只留言「不好用」，不說明位置或原因。';

UPDATE questions
SET choices = jsonb_set(
      jsonb_set(choices, '{1}', to_jsonb('Pages 會自動把 main 根目錄的檔案複製到 /docs，所以應該再重跑一次部署。'::text)),
      '{2}', to_jsonb('先反覆重新整理並等待快取更新，不需要檢查 Pages 設定的發布資料夾。'::text)),
    choice_explanations = jsonb_set(
      jsonb_set(choice_explanations, '{1}', to_jsonb('分支資料夾發布不會自動搬移根目錄檔案；重跑部署仍會使用設定的 /docs。'::text)),
      '{2}', to_jsonb('快取可能影響看到的版本，但此情境的檔案位於發布目錄之外，應先修正來源位置。'::text)),
    updated_at = now()
WHERE question_bank_code = 'G20-Q007'
  AND choices->>1 = 'Git 不允許在同一個分支放兩個 HTML 檔案。'
  AND choices->>2 = 'Pages 一定只會發布最新建立的檔案。';

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM questions
      WHERE question_bank_code = 'G19-Q006'
        AND choices->>1 = '只看 Commits 清單，確認作者有提交後就批准，不逐項比對程式差異。'
        AND choices->>2 = '只在本機開啟搜尋頁確認畫面能顯示，不檢查 PR 同時修改的共用元件與路由。'
        AND jsonb_array_length(choices) = 3
        AND jsonb_array_length(choice_explanations) = 3
        AND correct_choices = '[0]'::jsonb) <> 1 THEN
    RAISE EXCEPTION 'G19-Q006 update or postflight validation failed';
  END IF;

  IF (SELECT COUNT(*) FROM questions
      WHERE question_bank_code = 'G19-Q008'
        AND choices->>2 = '建議把錯誤訊息放進 placeholder，驗證失敗時不必另外呈現錯誤狀態。'
        AND choice_explanations->>2 = 'placeholder 是輸入提示，驗證失敗後仍需提供可辨認的錯誤回饋，不能用它取代錯誤狀態。'
        AND jsonb_array_length(choices) = 3
        AND jsonb_array_length(choice_explanations) = 3
        AND correct_choices = '[0]'::jsonb) <> 1 THEN
    RAISE EXCEPTION 'G19-Q008 update or postflight validation failed';
  END IF;

  IF (SELECT COUNT(*) FROM questions
      WHERE question_bank_code = 'G20-Q007'
        AND choices->>1 = 'Pages 會自動把 main 根目錄的檔案複製到 /docs，所以應該再重跑一次部署。'
        AND choices->>2 = '先反覆重新整理並等待快取更新，不需要檢查 Pages 設定的發布資料夾。'
        AND jsonb_array_length(choices) = 3
        AND jsonb_array_length(choice_explanations) = 3
        AND correct_choices = '[0]'::jsonb) <> 1 THEN
    RAISE EXCEPTION 'G20-Q007 update or postflight validation failed';
  END IF;
END;
$$;

COMMIT;
