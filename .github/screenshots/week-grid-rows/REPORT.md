# ra7 evidence

CSS width = zoomed width (viewport narrowed, DPR 1; not deviceScaleFactor). 1440 window: 100/125/150/175/200% = 1440/1152/960/823/720; 1280 window: 1280/1024/853/731/640. S=past stack, T=today, d=day. Worst-case fixture, clock pinned (Nov 2026).

## Mid-week (Wed, stack of 2)

| viewport | board | before | after | after loading ghost = board |
|---|---|---|---|---|
| 640 | 544 | ST / ddd / d | ST / dd / dd (grid) | yes |
| 720 | 624 | STd / ddd | STd / ddd (grid) | yes |
| 731 | 635 | STd / ddd | STd / ddd (grid) | yes |
| 768 | 672 | STd / ddd | STd / ddd (grid) | yes |
| 823 | 727 | STd / ddd | STd / ddd (grid) | yes |
| 853 | 757 | STd / ddd | STd / ddd (grid) | yes |
| 960 | 864 | STdd / dd | STd / ddd (grid) | yes |
| 1024 | 896 | STdd / dd | STd / ddd (grid) | yes |
| 1152 | 1024 | STddd / d | STd / ddd (grid) | yes |
| 1280 | 1152 | STdddd | STdddd (flex) | yes |
| 1440 | 1152 | STdddd | STdddd (flex) | yes |
| 1920 | 1152 | STdddd | STdddd (flex) | yes |

## Start of week (Mon)

| viewport | board | before | after | after loading ghost = board |
|---|---|---|---|---|
| 640 | 544 | Td / ddd / dd | T / ddd / ddd (grid) | yes |
| 720 | 624 | Tdd / dddd | Tdd / dddd (grid) | yes |
| 731 | 635 | Tdd / dddd | Tdd / dddd (grid) | yes |
| 768 | 672 | Tdd / dddd | Tdd / dddd (grid) | yes |
| 823 | 727 | Tdd / dddd | Tdd / dddd (grid) | yes |
| 853 | 757 | Tdd / dddd | Tdd / dddd (grid) | yes |
| 960 | 864 | Tddd / ddd | Tdd / dddd (grid) | yes |
| 1024 | 896 | Tddd / ddd | Tdd / dddd (grid) | yes |
| 1152 | 1024 | Tdddd / dd | Tdd / dddd (grid) | yes |
| 1280 | 1152 | Tdddddd | Tdddddd (flex) | yes |
| 1440 | 1152 | Tdddddd | Tdddddd (flex) | yes |
| 1920 | 1152 | Tdddddd | Tdddddd (flex) | yes |

## Thu (stack of 3)

| viewport | board | before | after | after loading ghost = board |
|---|---|---|---|---|
| 640 | 544 | ST / ddd | ST / ddd (grid) | yes |
| 720 | 624 | STd / dd | ST / ddd (grid) | yes |
| 731 | 635 | STd / dd | ST / ddd (grid) | yes |
| 768 | 672 | STd / dd | ST / ddd (grid) | yes |
| 823 | 727 | STd / dd | ST / ddd (grid) | yes |
| 853 | 757 | STd / dd | ST / ddd (grid) | yes |
| 960 | 864 | STdd / d | STddd (flex) | yes |
| 1024 | 896 | STdd / d | STddd (flex) | yes |
| 1152 | 1024 | STddd | STddd (flex) | yes |
| 1280 | 1152 | STddd | STddd (flex) | yes |
| 1440 | 1152 | STddd | STddd (flex) | yes |
| 1920 | 1152 | STddd | STddd (flex) | yes |

## Fri (stack of 4)

| viewport | board | before | after | after loading ghost = board |
|---|---|---|---|---|
| 640 | 544 | ST / dd | ST / dd (grid) | yes |
| 720 | 624 | STd / d | ST / dd (grid) | yes |
| 731 | 635 | STd / d | ST / dd (grid) | yes |
| 768 | 672 | STd / d | ST / dd (grid) | yes |
| 823 | 727 | STd / d | STdd (flex) | yes |
| 853 | 757 | STd / d | STdd (flex) | yes |
| 960 | 864 | STdd | STdd (flex) | yes |
| 1024 | 896 | STdd | STdd (flex) | yes |
| 1152 | 1024 | STdd | STdd (flex) | yes |
| 1280 | 1152 | STdd | STdd (flex) | yes |
| 1440 | 1152 | STdd | STdd (flex) | yes |
| 1920 | 1152 | STdd | STdd (flex) | yes |

## Next week (7 equal)

| viewport | board | before | after | after loading ghost = board |
|---|---|---|---|---|
| 640 | 544 | ddd / ddd / d | ddd / dd / dd (grid) |  |
| 720 | 624 | dddd / ddd | dddd / ddd (grid) |  |
| 731 | 635 | dddd / ddd | dddd / ddd (grid) |  |
| 768 | 672 | dddd / ddd | dddd / ddd (grid) |  |
| 823 | 727 | dddd / ddd | dddd / ddd (grid) |  |
| 853 | 757 | dddd / ddd | dddd / ddd (grid) |  |
| 960 | 864 | ddddd / dd | dddd / ddd (grid) |  |
| 1024 | 896 | ddddd / dd | dddd / ddd (grid) |  |
| 1152 | 1024 | dddddd / d | dddd / ddd (grid) |  |
| 1280 | 1152 | ddddddd | ddddddd (flex) |  |
| 1440 | 1152 | ddddddd | ddddddd (flex) |  |
| 1920 | 1152 | ddddddd | ddddddd (flex) |  |

## Empty week ghost

| viewport | board | before | after | after loading ghost = board |
|---|---|---|---|---|
| 640 | 544 | ddTd / ddd | ddT / dd / dd (grid) |  |
| 720 | 624 | ddTdd / dd | ddTd / ddd (grid) |  |
| 731 | 635 | ddTdd / dd | ddTd / ddd (grid) |  |
| 768 | 672 | ddTdd / dd | ddTd / ddd (grid) |  |
| 823 | 727 | ddTddd / d | ddTd / ddd (grid) |  |
| 853 | 757 | ddTddd / d | ddTd / ddd (grid) |  |
| 960 | 864 | ddTdddd | ddTdddd (grid) |  |
| 1024 | 896 | ddTdddd | ddTdddd (grid) |  |
| 1152 | 1024 | ddTdddd | ddTdddd (grid) |  |
| 1280 | 1152 | ddTdddd | ddTdddd (grid) |  |
| 1440 | 1152 | ddTdddd | ddTdddd (grid) |  |
| 1920 | 1152 | ddTdddd | ddTdddd (grid) |  |

## Loading ghost (mid-week)

| viewport | board | before | after | after loading ghost = board |
|---|---|---|---|---|
| 640 | 544 | ST / ddd / d | ST / dd / dd (grid) |  |
| 720 | 624 | STd / ddd | STd / ddd (grid) |  |
| 731 | 635 | STd / ddd | STd / ddd (grid) |  |
| 768 | 672 | STd / ddd | STd / ddd (grid) |  |
| 823 | 727 | STd / ddd | STd / ddd (grid) |  |
| 853 | 757 | STd / ddd | STd / ddd (grid) |  |
| 960 | 864 | STdd / dd | STd / ddd (grid) |  |
| 1024 | 896 | STdd / dd | STd / ddd (grid) |  |
| 1152 | 1024 | STddd / d | STd / ddd (grid) |  |
| 1280 | 1152 | STdddd | STdddd (flex) |  |
| 1440 | 1152 | STdddd | STdddd (flex) |  |
| 1920 | 1152 | STdddd | STdddd (flex) |  |

## Past days open: pastopen-wed

| viewport | after |
|---|---|
| 640 | ddT / dd / dd |
| 720 | ddT / dddd |
| 731 | ddT / dddd |
| 768 | ddT / dddd |
| 823 | ddT / dddd |
| 853 | ddT / dddd |
| 960 | ddT / dddd |
| 1024 | ddT / dddd |
| 1152 | ddT / dddd |
| 1280 | ddTdddd |
| 1440 | ddTdddd |
| 1920 | ddTdddd |

## Past days open: pastopen-thu

| viewport | after |
|---|---|
| 640 | ddd / Td / dd |
| 720 | dddT / ddd |
| 731 | dddT / ddd |
| 768 | dddT / ddd |
| 823 | dddT / ddd |
| 853 | dddT / ddd |
| 960 | dddT / ddd |
| 1024 | dddT / ddd |
| 1152 | dddT / ddd |
| 1280 | dddTddd |
| 1440 | dddTddd |
| 1920 | dddTddd |

## Past days open: pastopen-sun

| viewport | after |
|---|---|
| 640 | ddd / dd / dT |
| 720 | dddd / ddT |
| 731 | dddd / ddT |
| 768 | dddd / ddT |
| 823 | dddd / ddT |
| 853 | dddd / ddT |
| 960 | dddd / ddT |
| 1024 | dddd / ddT |
| 1152 | dddd / ddT |
| 1280 | ddddddT |
| 1440 | ddddddT |
| 1920 | ddddddT |

Text spill (scrollWidth>clientWidth) on name/meal/badge: 0 cases; page horizontal overflow: 0
