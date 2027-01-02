// Every cancer Concordance can check. Each one is a folder with its own questions, tree and
// test table. Nothing medical is shared between them: the same test name can mean different
// things in different cancers (HER2 sets the type of a breast cancer, but is one of ten
// genes to look for in a lung cancer).
//
// To add a cancer, add its folder and list it here. The engine and screens do not change.

import { BREAST } from './breast/index.js'
import { LUNG } from './lung/index.js'

export const CANCERS = [BREAST, LUNG]

export const getCancer = (id, cancers = CANCERS) => cancers.find((cancer) => cancer.id === id) || null
