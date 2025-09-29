#!/bin/bash

FOLDER=libs/database/src/migrations/
TYPEORM=./node_modules/typeorm/cli.js
TSNODE=ts-node/register
TSPATHS=tsconfig-paths/register

NAME=${1?missing - migration name.}
TIME=$(node -e "console.log(Date.now())")  # Current time in milliseconds

echo $NAME

node -r $TSNODE -r $TSPATHS $TYPEORM migration:create $FOLDER/$NAME -t $TIME &&
    echo "export * from './$TIME-$NAME';" >>$FOLDER/index.ts
wait
