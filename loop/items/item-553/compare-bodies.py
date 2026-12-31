import difflib
import glob
import re
import sys

mine = glob.glob("supabase/migrations/*_screen_work_spends_project_credit.sql")[0]


def read(path):
    with open(path) as file:
        return file.read()


def body(source, name):
    match = re.search(r"create (?:or replace )?function public\." + name + r"\(.*?\$\$.*?\$\$;", source, re.S)
    return match and match.group(0).replace("create function", "create or replace function", 1).splitlines()


source = read(mine)
others = [path for path in sorted(glob.glob("supabase/migrations/*.sql")) if path != mine]
late = False
for name in re.findall(r"create or replace function public\.(\w+)\(", source):
    newest = [path for path in others if body(read(path), name)][-1]
    late = late or newest > mine
    print(f"== {name}: newest other definition {newest}{'  RUNS AFTER THIS ITEM' if newest > mine else ''}")
    print("\n".join(difflib.unified_diff(body(read(newest), name), body(source, name), lineterm="", n=0)))
sys.exit(late)
