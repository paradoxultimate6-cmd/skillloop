"""Flask application factory and extension setup for SkillLoop."""

import os

from flask import Flask, render_template
from flask_login import LoginManager
from flask_sqlalchemy import SQLAlchemy
from flask_wtf.csrf import CSRFProtect
from sqlalchemy import event
from sqlalchemy.engine import Engine

from config import BASE_DIR, Config

# Shared Flask extensions initialized here and bound to the app in create_app().
db = SQLAlchemy()
login_manager = LoginManager()
csrf = CSRFProtect()


@event.listens_for(Engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record):
    """Ensure SQLite enforces ON DELETE CASCADE foreign key constraints."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def create_app(config_class=Config):
    """Create and configure a SkillLoop Flask application instance."""
    app = Flask(
        __name__,
        template_folder=os.path.join(BASE_DIR, "templates"),
        static_folder=os.path.join(BASE_DIR, "static"),
    )
    app.config.from_object(config_class)

    # Ensure the local data directory exists before opening SQLite.
    os.makedirs(os.path.join(BASE_DIR, "data"), exist_ok=True)

    # Attach extensions to this Flask app.
    db.init_app(app)
    login_manager.init_app(app)
    csrf.init_app(app)

    login_manager.login_view = "auth.login"
    login_manager.login_message = "Please sign in with your campus account to continue."
    login_manager.login_message_category = "info"

    # Import models inside app context so SQLAlchemy registers every table.
    from app.models import ExchangeRequest, Report, User, UserSkill  # noqa: F401

    @login_manager.user_loader
    def load_user(user_id):
        """Reload the logged-in User object from the session user ID."""
        try:
            return db.session.get(User, int(user_id))
        except (TypeError, ValueError):
            return None

    # Register modular Blueprints for authentication, student workflow, and admin console.
    from app.admin import admin_bp
    from app.auth import auth_bp
    from app.routes import main_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(main_bp)
    app.register_blueprint(admin_bp)

    # Custom error pages for forbidden (403) and missing (404) routes.
    @app.errorhandler(403)
    def forbidden_error(_error):
        return render_template("403.html"), 403

    @app.errorhandler(404)
    def not_found_error(_error):
        return render_template("404.html"), 404

    # Create database tables automatically if they do not yet exist.
    with app.app_context():
        db.create_all()

    return app
