import argparse

from workers.fetch import fetch
from workers.registry import load_registry
from workers.validate import validate


def main():
    parser = argparse.ArgumentParser(description="Validate curated sources and seeds offline.")
    parser.add_argument("--source", help="Report a network-free fetch plan for a registered source ID")
    args = parser.parse_args()
    validate()
    print("Source registry and seed validation passed")
    if args.source:
        source = load_registry().get(args.source)
        if source is None:
            parser.error("unknown source ID")
        fetch(source)
        print(f"Dry run for {source.id}: permission={source.permission}, extraction={source.extraction}")


if __name__ == "__main__":
    main()
