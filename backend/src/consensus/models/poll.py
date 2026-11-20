import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from consensus.core.database import Base

if TYPE_CHECKING:
    from consensus.models.survey import Survey
    from consensus.models.user import User


class Poll(Base):
    __tablename__ = "polls"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    creator_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    survey_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("surveys.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    position: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    auth_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    allow_multiple: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    show_voters: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    starts_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    # Relationships
    creator: Mapped["User"] = relationship()
    survey: Mapped[Optional["Survey"]] = relationship(back_populates="polls")
    options: Mapped[list["Option"]] = relationship(
        back_populates="poll",
        cascade="all, delete-orphan",
    )
    vote_records: Mapped[list["VoteRecord"]] = relationship(
        back_populates="poll",
        cascade="all, delete-orphan",
    )


class Option(Base):
    __tablename__ = "options"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    poll_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("polls.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    text: Mapped[str] = mapped_column(String(255), nullable=False)
    vote_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Relationships
    poll: Mapped["Poll"] = relationship(back_populates="options")
    vote_records: Mapped[list["VoteRecord"]] = relationship(
        back_populates="option",
        cascade="all, delete-orphan",
    )


class VoteRecord(Base):
    __tablename__ = "vote_records"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    poll_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("polls.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    option_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("options.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    voter_hash: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    # Relationships
    poll: Mapped["Poll"] = relationship(back_populates="vote_records")
    option: Mapped["Option"] = relationship(back_populates="vote_records")
    user: Mapped[Optional["User"]] = relationship()

    __table_args__ = (
        # XOR constraint: exactly one of user_id or voter_hash must be set
        CheckConstraint(
            "((user_id IS NOT NULL AND voter_hash IS NULL) OR (user_id IS NULL AND voter_hash IS NOT NULL))",
            name="ck_vote_records_voter_xor",
        ),
        # Partial unique index for authenticated voter per (poll, option)
        Index(
            "uq_vote_records_user_poll_option",
            "poll_id",
            "option_id",
            "user_id",
            unique=True,
            postgresql_where=text("user_id IS NOT NULL"),
        ),
        # Partial unique index for anonymous voter fingerprint per (poll, option)
        Index(
            "uq_vote_records_hash_poll_option",
            "poll_id",
            "option_id",
            "voter_hash",
            unique=True,
            postgresql_where=text("voter_hash IS NOT NULL"),
        ),
    )
