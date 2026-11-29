# 첫 집기 원본 검토

출처는 `LAYOUT 2.0 AGENCEMENT LIST fixture with picture.xlsx`이다.

| 항목 | 확인값 | 셀 |
|---|---|---|
| 품목 코드 | 5104408 | LINEAR!A5, TOTAL!A5 |
| 품목명 | SHELF 12CM 1M L2.0 | LINEAR!C5, TOTAL!D5 |
| 폭 | 1,000 mm | LINEAR!B5:C5, TOTAL!C5:D5의 품목명 |
| 깊이 | 120 mm | LINEAR!B5:C5, TOTAL!C5:D5의 품목명 |
| 재질 | METAL | LINEAR!G5, TOTAL!H5 |
| 참고 이미지 | 동일 품목의 두 방향을 보여 주는 이미지 | LINEAR!D5, TOTAL!E5 |
| 호환성 표기 | 1250 LOW GONDOLA | Sheet6!B5 |

폭과 깊이는 품목명에 적힌 공칭값이다. 1250은 호환 집기의 명칭에 포함된 값이다. 참고 이미지로 판 형상과 절곡 가장자리를 파악했으나 장착 방향, 전체 높이, 판재 두께, 홀의 지름·간격과 장착부 위치는 실측이 필요하다. 3D 미리보기의 높이 20 mm와 절곡 형상은 시각화를 위한 가정이다. 카탈로그값과 사용자가 시험한 치수는 화면에서 별도로 표시한다.

이번 검토 범위는 위 품목의 원본 셀과 이미지다.

## 로딩 바 5104406

| 항목 | 확인값 | 셀 |
|---|---|---|
| 품목명 | LOADING BAR 100CM BLACK L2.0 | LINEAR!C3, TOTAL!D3 |
| 공칭 길이 | 1,000 mm | LINEAR!B3:C3, TOTAL!C3:D3 |
| 재질 | METAL | LINEAR!G3, TOTAL!H3 |
| 참고 사진 | 검은 바 본체와 양 끝 돌출부 | LINEAR!D3, TOTAL!E3 |
| 호환성 | 1250 Low Gondola 전용 | Sheet6!B3 |

`LINEAR!B3`은 T형 기둥 사이의 바라고 설명한다. `Sheet6!B3`은 1250 Low Gondola 전용이라고 명시한다. T형 기둥이라는 표현만으로 High T-Grid와의 호환성을 판단할 수 없다. 깊이 30 mm와 높이 35 mm는 미리보기 전체 외형의 가정값이다. 본체 단면, 유효 길이와 끝단 체결부의 치수 및 방식은 실측 또는 도면 확인이 필요하다.

## L65 배치 PDF 대조

아래는 `L65 - Rayout (team working file).pdf`의 PDF 뷰어 기준 페이지 번호다.

| 쪽 | 확인 내용 | 현재 적용 범위 |
|---|---|---|
| 2 | 매장 구역과 High L-grid, High T-grid, TG, Low Grid 구분 | 배치 작업에서 유형을 구분할 근거. 개별 집기 코드나 체결 상세는 표시되지 않음 |
| 22 | Running 장갑 진열의 ‘쉘브’ 표기 | 선반 진열 사례. 5104408의 사용 여부는 확인되지 않음 |
| 47 | 진열 정면도와 ‘0.6LM (0.3LM 쉘브 × 2)’ 표기 | 다른 폭의 선반 구성도 존재함을 보여 줌. 해당 사례를 1,000 mm 품목과 매칭할 근거는 없음 |
| 51 | Fitness & HSA 진열의 20번째 칸, 28칸 등 슬롯 기준 배치 메모 | 슬롯 번호를 기준으로 높이를 지정하는 작업의 근거. 슬롯 간격·첫 슬롯 높이·로딩 바 품목은 확인되지 않음 |

두 품목의 3D 외형은 위 엑셀 사진을 바탕으로 근사했다. PDF는 매장과 진열 맥락에 사용했다. 1250 Low Gondola 지지 구조의 슬롯 간격, 기준 높이와 맞물리는 끝단 치수를 확인하면 조립 검증으로 넘어갈 수 있다.

슬롯 배치 미리보기는 PDF 51쪽의 번호 기반 배치 방식에서 착안했다. 20번과 28번은 해당 페이지의 선반 메모에 등장하는 예시 번호이며, 5104406 로딩 바의 실제 설치 위치로 확인된 값은 아니다. 슬롯 40개, 하단부터 세는 방향, 지지 구조와 간격은 미리보기 기준이다.

## 조립 검토 모델

- TOTAL 106행 5104396은 낮은 양면 곤돌라, 측면 철망, 하부 받침판이 보인다. 107행 5220421의 연장 모듈에는 기둥 하나, 상하 연결재와 바닥판이 보인다. 뷰어는 이음부에서 기둥을 공유한다. 내부 볼트와 잠금 치수는 미확인이다.
- LINEAR 3행 로딩 바는 끝단 돌출부가 있는 금속 보이다. 54·56행에서 바를 감싸는 어댑터와 브래킷을 확인했다. 뷰어의 걸림부 형상은 근사치이며, 바에 걸리는 부품과 기둥에 지지되는 선반의 형상을 구분했다. 품목별 실제 체결 적합성은 추가 확인 대상이다.
- LINEAR 18행은 낮은 그리드를 24-wire로 설명한다. 슬롯과 가로 와이어를 일대일로 표시한 것은 모델 가정이다. High 44개 장착 위치는 사용자 사양이다.
- PDF 6–7쪽은 정면 진열도, 8–15쪽은 러닝 의류 진열 사례다. 9·11·14쪽에서 연속되는 와이어 면, 돌출 발, 상하 진열 높이를 확인했다. 이 자료로 High L/T 각각의 발 단면이나 체결 방식을 확정할 수 없어 편측·양측 발을 검토용으로 구현했다.
- TG 2–5행은 독립 베이스, 한 쌍의 측면 프레임, 백본, 1.2 m 로딩 바를 구분한다. 6–14행은 전용 집기다. 한국형 커버와 카탈로그 백보드의 동일성, 슬롯 개구와 고정 방식은 미확인이다.
- ARCH 4행의 5428806은 상부 아치용 1 m 가로재다. 별도 상품 진열용 Cross Bar의 코드는 원본에서 확정하지 못했다. 아치 부품을 로딩 바에 장착하는 규칙은 두지 않았다.
- 5139976은 LINEAR에서 Flat Peg, Sheet6에서 Tube Peg로 표기가 다르다. 품목 선택기는 LINEAR 명칭을 사용한다. 5281871의 36M 표기는 검증되지 않아 360 mm 변형으로 등록하지 않았다.

### L65 현장 명칭

사용자가 LINEAR 원본 사진으로 확인한 대응이다. 사진 A(5139976 Flat Peg)는 **볼펙**, B(5312888 Tube Peg)는 **티팩**, C(5104409 Wire Peg)는 **와이어팩**, E(5312889 Blister Peg)는 **블리스터**, F(5139979 U Peg)는 **유팩**이다. 사진 D(5428395 Ball Peg)의 현장 명칭은 미확인이다. 뷰어에는 등록된 같은 종류의 변형에도 현장 명칭을 함께 표시한다.

### 블리스터 돌출 길이와 호환성

LINEAR 12·14행과 Sheet6 12·14행에서 5281918의 360 mm와 5312889의 480 mm를 교차 확인했다. Sheet6는 둘 다 1250 Gondola 계열로 표기하며 48 cm에는 LOW가 명시되어 있다. 두 모델은 Low Grid 선택 목록에 등록했다. 현장의 High/Low별 사용 길이는 별도 배치 규칙이며, 하이 그리드용 품목 및 길이 대응은 확인 대기다. 원본 사진에 보이는 두 가닥 와이어와 연결된 앞끝을 형상화했다. 선경과 끝단 굽힘은 근사값이다.

**L65 현장 규칙 확인** — 사용자가 티팩·볼펙·와이어팩·블리스터는 High L/T에서 480 mm, Low에서 360 mm를 쓴다고 확인했다. 앞서 기록한 호환성은 카탈로그 표기이며 현장 선택기는 이 운영 기준을 따른다. 5281871은 짧은 와이어팩 사진을 제공하며 원문은 36M이다. 모델의 360 mm는 현장 기준이고 이 SKU의 카탈로그 길이는 미확인이다. 유팩과 TG에는 별도 규격을 유지한다.

### 행잉바 체결 방식 정정

L65의 행잉바는 카탈로그의 Loading Bar다. LINEAR!D3에서 양끝 위 돌출부를 확인했다. 확대 사진으로는 갈고리 안쪽 단면을 판독할 수 없다. 사용자 현장 설명에 따라 양쪽 상단 갈고리를 기울여 홈에 삽입하고 위로 민 뒤 내려 걸어 고정하는 체결 방식으로 정정했다. 조립 뷰에서 바 본체 뒷면은 기둥 홈의 전면에 밀착하고 갈고리 목은 홈 아랫단에 놓인다. 갈고리 두께, 굽힘 형상과 실제 삽입 여유는 추정이다.

### 볼펙·티팩의 행잉바 쪽 결합부 사진 비교

LINEAR!D10(볼펙 5281882)과 D11(티팩 5281902)의 36 cm 제품은 모두 뒤쪽에 짧게 절곡된 판금 걸쇠가 보인다. 두 사진의 외형은 비슷하며 내부 치수, 별도 잠금장치, 장착 동작의 순서는 확인되지 않는다. D7(볼펙 5139976)과 D13(티팩 5312888)의 48 cm 사진도 비교했으나 D7의 각도상 두 걸쇠의 상세 단면이 같다고 확정하기 어렵다. TOTAL!E106 완성 사진에서는 결합부 뒤편이 가려진다.

### L65 사용자 조립 검토 통과

사용자가 다음 세 가지 화면 검토 항목을 모두 통과로 확인했다.

1. Low Grid의 36 cm 볼펙·티팩과 행잉바의 측면 결합 형상
2. High L/T 전환 시 48 cm 픽스처와 두 구조의 바닥 발 방향
3. 두 베이의 중앙 기둥 공유 및 커버 탈착 시 장착 홈 노출 위치

승인 범위는 해당 화면의 조립 외형이다. 치수의 실측 여부는 각 품목의 기존 출처를 따른다. TG 2.0 조립체는 별도 검토 대상으로 남겨 둔다.

### L65 TG 2.0 베이스 확인

사용자가 카탈로그 도해와 현재 3D 모델의 비교 이미지를 검토한 뒤, L65 매장에서는 TG 2.0 베이스의 중앙이 막혀 있다고 확인했다. 현재 모델의 평판형 바닥 외형을 L65 기준으로 승인했다. 카탈로그 TG!D2(5428593)의 테두리 도해는 부품 참고 자료이며, 이번 확인 범위는 매장에 조립된 베이스의 외형이다.

### L65 TG 2.0 행잉바와 전용 집기 장착 검토

사용자가 TG 2.0의 1.2 m 행잉바(5428596)도 일반 그리드와 같이 양끝 갈고리가 기둥 홈에 걸려 고정된다고 확인했다. 모델에 적용된 기둥 홈 장착 방식과 일치한다. 끝단의 상세 치수는 미실측 상태다.

TG!D9의 U Peg(5428602) 도해에는 양쪽 끝에 각각 체결부가 보인다. TG!D11의 Shoe Rack(5428604) 도해에는 랙 뒤쪽에 별도의 브래킷이 보인다. 현재 미리보기는 공통 중앙 걸쇠와 양쪽 보조 블록을 사용하므로 두 전용 장착 형상을 구분해 모델링할 근거가 있다. 도해에서 어느 부위에 체결하는지와 실제 체결 순서를 확정하기는 어렵다.

사용자가 TG 2.0 전용 집기 도면을 포함한 검토를 마쳤다고 확인했다. 이후 TG 유팩 5428602에는 양끝 체결부를, 슈랙 5428604에는 뒤쪽 브래킷과 두 받침판을 반영했다. 체결 치수와 상세 동작은 실물 기준으로 미확인이다.

### 매장 재구성 기준 도면

PDF 2쪽에 삽입된 501 × 517 px 평면 이미지에서 원본 좌표를 추출했다. 페이지에 배치된 이미지의 가로세로 비율이 원본과 달라 원본 기준으로 추적했다. 5쪽 Running, 33쪽 Hiking, 50쪽 Fitness & HSA 상세도를 참고했다. 하단 치수선의 수치와 단위는 판독할 수 없어, 반복 1 LM 모듈의 도상 폭 약 20 px를 임시 축척으로 사용했다. 외곽의 불명확한 부분, 벽 높이와 두께, 개별 집기 형식과 수량, 통로 실폭은 검증 전이다. 현재 모델의 집기 열은 배치 확인용 단순 형상이다.

### 두 축 보정 및 통로·출입구 대조

- 기준은 2쪽에 내장된 원본 JPEG의 좌상단 (0,0)이다. 하단 치수선 영역을 분리해 확대했으나 숫자는 판독 불가다. 아래 수치는 건축 실측 검증값이 아니다.
- 가로는 Running 하단 x=65→245의 9모듈과 Hiking x=345→425의 4모듈을 합산했다. 260 px / 13 m = 20 px/m.
- 세로는 Running 중앙 y=301→417의 6모듈, Running 왼쪽 y=311→444의 7모듈, Seasonal 오른쪽 y=177→291의 6모듈을 합산했다. 363 px / 19 m ≈ 19.1 px/m. 구간별로 약 19.0–19.3 px/m이며 개별 셀 간격은 18–20 px로 일정하지 않다. 반복된 양면 진열은 한 면만 셌다.
- 5쪽은 Running 중앙 두 열과 각 열의 TG 끝단, 33쪽은 Hiking의 행 간격과 동측 출입문 표식 2곳을 교차 확인하는 데 사용했다. 출입구는 표식 중심에 표시했다. 문틀 끝점이나 유효 개구 폭은 확인되지 않았다.
- Running 중앙 열 사이 50 px × 0.05 = 약 2.5 m, Hiking 상부 열 사이 40 px × 19/363 ≈ 2.1 m. 표시는 도면 집기 가장자리 기준이며 상품 돌출과 설치 편차는 포함하지 않는다.

### 상업 LM 집계 보정

2쪽의 0.5 표기 저상 집기 5열에는 각 판매면에 두 개의 반 미터 모듈을 지정했다. Seasonal과 Hiking이 마주 보는 5모듈 열은 물리적으로 한 열이며 판매면을 별도 스포츠에 배정했다. Running과 Hiking의 경계에 있는 7모듈 열도 판매면을 각각 배정했다. 출처 대조용 등록값은 추적된 구조를 설명하며, 2쪽 서술 및 내장 표의 합계를 맞추기 위해 조정하지 않았다. 기존 저장 변경안은 각 안에 저장된 모듈 규칙을 따른다.

Architecture is defined in `src/l65-architecture.js` and shared by rendering and routing. The traced polygons and rectangles retain the earlier scale estimates. Heights are visual and occlusion assumptions: 2.7 m walls and columns, 2.15 m fitting rooms, 1.05 m till, and 0.34 m for the rectangle labelled Brick. Staff room is an excluded obstacle and Staff 2nd Space is shown outside the walkable sales floor, following the labels on page 2. Door jambs, queue approach and height values remain unmeasured.

### PDF 2쪽 집계 출처 대조

페이지 본문 주석은 Running 51, Hiking 32, Seasonal 26, Fitness & HSA 19로 총 128 LM을 기재한다. 구조별로 High L 43.5 LM, High T 66 LM, Low 8 LM, TG 6개를 별도로 적는다. 내장 래스터 표는 Running 47, Hiking 28, Low Grid 10, Seasonal 25, Fitness & Acc 17, TG 6으로 총계 133을 기재한다. 내장 표에서 TG는 LM 열에 기재되어 있어 웹에서는 별도의 TG 행에도 이를 표시한다. 현재 모델은 베이와 판매면 기준으로 계산한다. 도면의 주석 및 내장 표를 실측 정답으로 합치지 않았다.

워크스페이스, Downloads, 첨부 경로를 다시 확인했으나 별도 비상 대피 도면 IMG_9728.jpeg는 찾을 수 없었다.

PDF p.5 was mapped to traced rows r7 (west central Running row), r9 (east central Running row), and the Running face of r12. The stored ranges follow the orientation of the drawn selling face. Mixed product families occupy separate spans on the same face. The right side of r9 only shows a portion of the 1.5 LM men's underwear total, so the final visible bay carries the family without using the legend total to extend the row. P.5 families are planned allocations, not evidence of current inventory. Wall and Low Grid families with ambiguous positional mappings remain unassigned.

### 스포츠 구역 레이어

PDF 2쪽에서 Running, Hiking, Seasonal 벡터 채움의 페이지 좌표를 추출했다. 같은 페이지에 내장된 501 × 517 px 이미지의 배치 좌표를 사용해 원본 래스터 좌표로 역변환한 뒤 보정 축척을 적용했다. 도면 밖으로 넘어가는 채움은 판매 공간 외곽에서 잘랐다. 채움의 겹침은 유지했다. Fitness & HSA 부근의 황색 영역은 실제 스포츠 경계인지 불명확해 별도의 영역으로 추적하지 않았다. 이 레이어는 원본 계획 비교용이며 분석의 스포츠 방문율은 실제로 체류한 집기 판매면을 기준으로 한다.

### Merchandise and customer 3D previews

The fixture view places recognizable product-family proxies on the traced Running faces from PDF p.5. It also shows p.50 Fitness, yoga mats, and fitness rings/hip bands/power balls on the clearly labeled north, west, and central faces. The unclear p.50 east-side code remains unassigned. Proxy counts, colours, fixture display levels, footwear shapes and garment details are visual assumptions. A custom authored display on the same bay and face takes precedence. The source plan preview products are not imported stock records or SKU-specific geometry; only products explicitly assigned to mounting positions enter per-product simulation metrics and attachment quantities.

Customer playback renders procedural, clothed humanoids with motion derived from the simulated position, heading and walking state. They are generic models with varied colours and scale, not scans of actual visitors. The followed avatar is hidden from its own eye-level camera.

Page 33 adds product-family ranges for distinct Seasonal and Hiking selling faces, including gloves, beanies, skiing accessories, clothing layers, shoes, backpacks, hats and socks. Translated labels are matched by location and selling face. The Seasonal northern island and Hiking backpack island show three labeled bays on p.33 versus larger traced runs on p.2. Only the three labeled positions receive the corresponding families. Positions and proportions within annotations remain approximate. Visual objects use representative forms and do not assert specific catalogue products.

PDF pp.28–29 provide original men's running-shoe cutouts with visible item codes. The six unique images under the p.28 menswear heading and the first six footwear images aligned with p.29's men's running selection appear as shelf labels on the p.5 men's shoe run. Three trailing p.29 shoes without an aligned men's campaign panel were not assigned. The left-to-right order is a visual arrangement, not an installation record. Shoe shape remains a representative 3D proxy; the shelf image is the source raster for the labelled item.

The 12 running shoe cutouts also drive side-profile 3D previews. The local generator trims the paper margins, samples each shoe's upper and lower outline, and maps the photo onto the broad faces of a shallow extrusion. The depth, edge colours, bevel and length are display assumptions. The original photo is a single view, so sole tread, far-side detail and dimensions are unverified. A locally imported model for the same shoe code supersedes the outline preview.

The operator clarified that the three lower-left Running aisles are Women’s Running, Running Shoes and Men’s Running from left to right. Men’s Running has the most traffic, followed by Women’s Running and then Running Shoes. The earlier central-aisle-first interpretation was superseded. No numerical footfall counts were supplied.

### High L/T 프레임과 배치 검토용 파티션

엑셀 `LINEAR!D56`(5428556)은 브래킷 사진이며, 배경에서 슬롯 기둥과 와이어 면을 확인할 수 있다. `LINEAR!D16`(5422924)은 44선 양면 배경판을 보여 준다. `TOTAL!E16` 및 `Sheet6` 1행은 해당 배경판을 5461299로 기록하므로 동일 코드로 단정하지 않았다. 원본에서 High L/T 완제품 코드, 발 단면과 돌출 치수는 확인하지 못했다. 받침은 기존 기술 뷰어의 검토 치수를 사용해 High L은 앞쪽, High T는 양쪽으로 표현한다. 사진에는 없는 통판 받침대는 High 프레임에 그리지 않는다.

기존 L65 시나리오에서 커버 값이 생략된 High 행은 과거의 배치·가시성 파티션을 유지한다. 실제 형상을 보여 주는 3D에서는 와이어와 기둥을 표시한다. 명시적으로 Covered를 선택하면 배경판을 표시하며, 기존 측면 파티션은 추가하지 않는다.
