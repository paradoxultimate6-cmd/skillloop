"""WTForms classes with server-side validation for SkillLoop authentication and profiles."""

from flask import current_app
from flask_wtf import FlaskForm
from wtforms import (
    BooleanField,
    PasswordField,
    SelectField,
    SelectMultipleField,
    StringField,
    SubmitField,
    TextAreaField,
)
from wtforms.validators import DataRequired, Email, EqualTo, Length, ValidationError
from wtforms.widgets import CheckboxInput, ListWidget

from config import Config


def validate_allowed_email_domain(_form, field):
    """Ensure the email belongs to the configured ALLOWED_EMAIL_DOMAIN."""
    email_value = (field.data or "").strip().lower()
    allowed_domain = current_app.config.get("ALLOWED_EMAIL_DOMAIN", "gmail.com").lower()
    if "@" not in email_value:
        raise ValidationError("Please enter a valid email address.")
    local_part, domain_part = email_value.rsplit("@", 1)
    if not local_part or domain_part != allowed_domain:
        raise ValidationError(
            f"Registration and login are restricted to @{allowed_domain} email addresses."
        )


class MultiCheckboxField(SelectMultipleField):
    """Renders a list of checkboxes for selecting multiple weekly availability slots."""

    widget = ListWidget(prefix_label=False)
    option_widget = CheckboxInput()


class RegisterForm(FlaskForm):
    """Student registration form enforcing email domain and mandatory consent."""

    full_name = StringField(
        "Full Name",
        validators=[
            DataRequired(message="Full name is required."),
            Length(min=2, max=100, message="Name must be between 2 and 100 characters."),
        ],
    )
    email = StringField(
        "College / Campus Email",
        validators=[
            DataRequired(message="Email address is required."),
            Email(message="Enter a valid email address."),
            validate_allowed_email_domain,
        ],
    )
    department = SelectField(
        "Department",
        choices=[(d, d) for d in Config.DEPARTMENTS],
        validators=[DataRequired(message="Please select your department.")],
    )
    semester = SelectField(
        "Current Semester",
        choices=[(str(i), f"Semester {i}") for i in range(1, 9)],
        validators=[DataRequired(message="Please select your semester.")],
    )
    password = PasswordField(
        "Password",
        validators=[
            DataRequired(message="Password is required."),
            Length(min=6, max=128, message="Password must be at least 6 characters."),
        ],
    )
    confirm_password = PasswordField(
        "Confirm Password",
        validators=[
            DataRequired(message="Please confirm your password."),
            EqualTo("password", message="Passwords must match."),
        ],
    )
    consent_given = BooleanField(
        "I consent to SkillLoop storing my profile, skills, and availability for peer matching, and I understand I can delete my account and data at any time.",
        validators=[
            DataRequired(
                message="You must check the data-use consent box to create an account."
            )
        ],
    )
    submit = SubmitField("Create Account")


class LoginForm(FlaskForm):
    """User login form restricting access to the configured email domain."""

    email = StringField(
        "Email Address",
        validators=[
            DataRequired(message="Email address is required."),
            Email(message="Enter a valid email address."),
            validate_allowed_email_domain,
        ],
    )
    password = PasswordField(
        "Password",
        validators=[DataRequired(message="Password is required.")],
    )
    remember = BooleanField("Keep me signed in")
    submit = SubmitField("Sign In")


class ProfileForm(FlaskForm):
    """Form for editing student profile metadata and weekly availability slots."""

    full_name = StringField(
        "Full Name",
        validators=[
            DataRequired(message="Full name is required."),
            Length(min=2, max=100),
        ],
    )
    department = SelectField(
        "Department",
        choices=[(d, d) for d in Config.DEPARTMENTS],
        validators=[DataRequired()],
    )
    semester = SelectField(
        "Semester",
        choices=[(str(i), f"Semester {i}") for i in range(1, 9)],
        validators=[DataRequired()],
    )
    bio = TextAreaField(
        "Short Bio",
        validators=[
            Length(max=400, message="Bio cannot exceed 400 characters."),
        ],
    )
    availability = MultiCheckboxField(
        "Weekly Availability Slots",
        choices=[(slot, slot) for slot in Config.AVAILABILITY_SLOTS],
    )
    submit = SubmitField("Save Profile")


class AddSkillForm(FlaskForm):
    """Form for adding a skill to teach ('offer') or learn ('want')."""

    skill_name = StringField(
        "Skill Name",
        validators=[
            DataRequired(message="Please enter a skill name."),
            Length(min=1, max=100, message="Skill name must be under 100 characters."),
        ],
    )
    skill_type = SelectField(
        "Skill Role",
        choices=[("offer", "Skill I Can Teach"), ("want", "Skill I Want to Learn")],
        validators=[DataRequired()],
    )
    proficiency = SelectField(
        "Proficiency Level",
        choices=[(p, p) for p in Config.PROFICIENCY_LEVELS],
        default="Intermediate",
    )
    submit = SubmitField("Add Skill")
