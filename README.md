# Fixture Studio

엑셀 품목 5104408 선반과 5104406 로딩 바를 선택해 카탈로그 치수를 3D 형상으로 확인하는 로컬 프로토타입입니다.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

브라우저에서 터미널에 표시된 주소를 엽니다. 폭·깊이·높이를 바꾸면 모델이 갱신됩니다. Reset은 선택한 품목의 카탈로그 치수와 미리보기 가정값을 복원합니다.

치수 출처, PDF 대조 결과, 실측 항목은 [원본 검토](docs/SOURCE_AUDIT.md)에 있습니다. 참고 이미지는 현재 작업 폴더의 `public/reference/`에 로컬로 보관합니다. 새 체크아웃에서도 뷰어는 실행되며, 참고 이미지 섹션은 파일이 있을 때 나타납니다.

## 슬롯 배치

**Slot layout**에서 지지 구조 한 칸에 로딩 바를 배치합니다. 슬롯은 아래에서 위로 세며 20번과 28번은 바로 선택할 수 있습니다. **Save placement**를 누르면 슬롯 번호가 현재 브라우저에 저장됩니다. 새로고침 후 **Slot layout**을 열면 저장한 위치를 불러옵니다.

공칭 길이 1,000 mm를 사용합니다. 지지 구조, 슬롯 40개와 그 간격은 미리보기용입니다. 저장되는 값은 슬롯 번호이며, 추후 실측을 반영할 때 슬롯별 화면 위치를 다시 계산할 수 있습니다.

## Fixture Builder

Choose a grid and bay count, then select or drag components onto the front or rear selling face. Bar-mounted parts require a loading bar. Baskets also require a support bar two slots below. Use **Mount here** with the bay, slot, and horizontal position controls for keyboard or touch operation. The translucent preview shows modeled fit. Amber indicates an unverified fit or dimension.

Save named assemblies to **My Fixtures**. Templates live in browser storage and can be renamed, edited, duplicated, or transferred as JSON. In **Store Plan → Implementation**, select a template from **Fixture to add** or drag its card onto the plan. Use **Edit in Fixture Builder** on a selected grid to update that instance in one undoable change. **Save** restores the proposal on reload, and **Save snapshot** keeps a separately named layout for comparison.

The **Advanced Settings** link opens technical inspection, including catalogue evidence, dimension parameters, and exploded views. Local reference images are used when available. Technical viewer settings are independent of the saved assembly.

### Workbook source catalogue

With Python 3, openpyxl and Pillow available, run `python3 scripts/import-catalogue.py "/path/to/original.xlsx"`. Open **Workbook source catalogue** in the technical inspection page to search the original rows. Generated snapshots and images are stored in the ignored `public/reference/catalogue/` directory. Source cells are retained verbatim where possible. Availability in source search does not verify geometry or mounting compatibility.

Use **Implementation → Export layout JSON** to save a portable baseline or proposal. **Import layout JSON** restores a compatible file as an editable proposal with undo available. Use **Save snapshot** to retain it in the local comparison library.

In **Merchandising → Local 3D asset**, choose the proxy type and load a self-contained GLB or glTF. The model is fitted uniformly inside the corresponding proxy envelope. Scenarios store the display type only. The model file is saved for this store in the current browser and restored after refresh.

In **Implementation**, use **Split row** to separate a connected fixture run at a bay boundary. Select two matching, aligned rows and use **Join rows** to rebuild the run. Both operations carry merchandising and product-family ranges with the bays and can be undone.

**Simulation → Run customers** renders clothed 3D shoppers. Use **3D** for overview and **Customer view** during playback to see the store at eye level. Running and Fitness rows with a known family from the source PDF display representative product shapes. Explicitly assigned product displays override the family preview for that bay and face.

**Simulation → Customer 3D model** accepts a local self-contained GLB or glTF as the customer appearance for this store in this browser. Use a standing, Y-up model facing +Z. The display fits the model to 1.72 m and keeps its feet at floor level. Named walking and idle animation clips are optional. The simulation traces and mobile clearance remain tied to the customer assumptions, independent of the cosmetic model.

Leave the product field blank to replace an entire display proxy type. Enter an exact assigned product name or a men's running-shoe code to replace only that product's appearance. Exact models fit the existing display envelope. Local model files are saved by store in this browser. Imported layout JSON does not include model files.

To rebuild the local men's running shoe previews from the supplied PDF, use Python with PyMuPDF and Pillow. Run `python3 scripts/extract-running-shoes.py "/path/to/L65.pdf"` followed by `python3 scripts/build-shoe-profiles.py`. The generated images and geometric outlines are local reference assets and are excluded from version control.

### Production browser verification

Run `npm run typecheck`, `npm test`, and `npm run test:browser`. The last command builds the app and serves it on a temporary local port. It uses the installed Chrome channel by default, or the Chromium executable specified by `STORE_TWIN_CHROMIUM`. The test creates an isolated browser session.
