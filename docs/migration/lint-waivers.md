# Lint waivers

## apps/admin

| Rule                                   | Findings |
| -------------------------------------- | -------- |
| eslint/curly                           | 310      |
| typescript/array-type                  | 262      |
| typescript/no-unsafe-type-assertion    | 112      |
| import/consistent-type-specifier-style | 91       |
| import/no-namespace                    | 44       |
| typescript/consistent-type-imports     | 36       |
| eslint/no-console                      | 26       |
| typescript/no-import-type-side-effects | 22       |
| react/button-has-type                  | 19       |
| eslint/object-shorthand                | 14       |
| react/no-unescaped-entities            | 13       |
| unicorn/prefer-string-replace-all      | 10       |
| unicorn/prefer-number-properties       | 8        |
| unicorn/catch-error-name               | 7        |
| quality/no-array-filter-map            | 5        |
| eslint/no-empty                        | 5        |
| unicorn/text-encoding-identifier-case  | 4        |
| unicorn/numeric-separators-style       | 4        |
| @nkzw/no-instanceof                    | 4        |
| unicorn/prefer-single-call             | 3        |
| unicorn/prefer-node-protocol           | 3        |
| eslint/eqeqeq                          | 3        |
| unicorn/prefer-set-has                 | 2        |
| unicorn/consistent-function-scoping    | 2        |
| unicorn/prefer-at                      | 1        |
| typescript/no-unsafe-return            | 1        |
| eslint/no-useless-assignment           | 1        |

## tools

| Rule                            | Findings |
| ------------------------------- | -------- |
| anti-slop/no-runtime-typeof     | 3        |
| anti-slop/no-unknown-parameters | 1        |

## Owner-enforced, waived for the migration

| Rule                            | Findings |
| ------------------------------- | -------- |
| anti-slop/no-runtime-typeof     | 9        |
| react/purity                    | 3        |
| anti-slop/no-unknown-parameters | 1        |

| Rule                            | Location                                                          |
| ------------------------------- | ----------------------------------------------------------------- |
| anti-slop/no-runtime-typeof     | apps/admin/admin/data-table/columns/DataTableColumnToggle.tsx:179 |
| anti-slop/no-runtime-typeof     | apps/admin/admin/data-table/toolbar/DataTableToolbar.tsx:115      |
| anti-slop/no-runtime-typeof     | apps/admin/admin/data-table/columns/DataTableHeader.tsx:45        |
| anti-slop/no-runtime-typeof     | apps/admin/admin/components/editors/JsonEditor.tsx:29             |
| anti-slop/no-runtime-typeof     | apps/admin/admin/components/editors/JsonEditor.tsx:39             |
| anti-slop/no-runtime-typeof     | apps/admin/admin/components/editors/JsonEditor.tsx:41             |
| anti-slop/no-runtime-typeof     | apps/admin/admin/lib/filters.ts:19                                |
| anti-slop/no-runtime-typeof     | apps/admin/admin/lib/filters.ts:26                                |
| anti-slop/no-runtime-typeof     | apps/admin/shared/components/ui/sidebar.tsx:526                   |
| react/purity                    | apps/admin/admin/data-table/cells/DataTableCells.tsx:122          |
| react/purity                    | apps/admin/admin/forms/modules/fields/DateField.tsx:108           |
| react/purity                    | apps/admin/shared/components/layout/Footer.tsx:50                 |
| anti-slop/no-unknown-parameters | apps/admin/features/lyrics/search/hooks/useSongSearch.ts:43       |
