@echo off
setlocal enabledelayedexpansion

if "%1"=="" (
    echo Error: missing migration name.
    echo Usage: m.generate.bat [migration-name]
    exit /b 1
)

set NAME=%1

echo Generating migration: %NAME%

cmd /c "set "DB_HOST=127.0.0.1" && set "DB_PORT=5434" && yarn typeorm migration:generate -d libs/database/src/typeorm.config.ts libs/database/src/migrations/%NAME%"

if %ERRORLEVEL% equ 0 (
    echo Migration generated successfully!
) else (
    echo Failed to generate migration.
    exit /b 1
)
