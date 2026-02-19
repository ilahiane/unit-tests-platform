from pydantic import BaseModel
from typing import Any, Dict, Optional, Literal, Union, List

QuestionType = Literal["TF", "SINGLE", "MULTI"]

# ✅ options peut être :
# - dict (ex: {"A":"...", "B":"..."})
# - list (ex: [{"id":"A","text":"..."}, ...])
OptionsType = Union[Dict[str, Any], List[Dict[str, Any]]]

class QuestionIn(BaseModel):
    unit_id: int
    type: QuestionType
    statement: str
    options: Optional[OptionsType] = None   # ✅ FIX
    correct_answer: Dict[str, Any]
    explanation: str = ""
    image_url: Optional[str] = None
    is_active: bool = True

class QuestionOut(QuestionIn):
    id: int
