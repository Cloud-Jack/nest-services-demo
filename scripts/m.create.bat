@echo off
setlocal enabledelayedexpansion

set FOLDER=libs/database/src/migrations/
set TYPEORM=./node_modules/typeorm/cli.js
set TSNODE=ts-node/register
set TSPATHS=tsconfig-paths/register

if "%1"=="" (
    echo Error: missing migration name.
    echo Usage: m.create.bat [migration-name]
    exit /b 1
)

set NAME=%1
for /f %%i in ('node -e "console.log(Date.now())"') do set TIME=%%i

echo Creating migration: %NAME%
echo Timestamp: %TIME%

node -r %TSNODE% -r %TSPATHS% %TYPEORM% migration:create %FOLDER%/%NAME% -t %TIME%

if %ERRORLEVEL% equ 0 (
    echo export * from './%TIME%-%NAME%'; >> %FOLDER%/index.ts
    echo Migration created successfully!
) else (
    echo Failed to create migration.
    exit /b 1
)
