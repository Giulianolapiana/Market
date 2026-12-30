from typing import Annotated

from pydantic import Field, StringConstraints
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Hidden from repr because the URL carries the database password.
    database_url: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1), Field(repr=False)
    ]
