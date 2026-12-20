-- Personal income tax planner inputs, keyed by Buddhist-era tax year:
-- { "2569": { "deductions": {...}, "withheld": 0,
--             "hasNonEarningSpouse": false, "incomeOverride": null } }
-- Nullable: no row value means the user hasn't opened the tax tab yet.
alter table spending_board.board_settings
  add column tax jsonb;
