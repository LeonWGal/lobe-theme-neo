from __future__ import annotations

import html
import json
import logging
import random
import shutil
import traceback
from pathlib import Path

import gradio as gr
from dynamicprompts.wildcards import WildcardManager
from dynamicprompts.wildcards.collection import WildcardTextFile
from dynamicprompts.wildcards.tree import WildcardTreeNode

from modules import script_callbacks

try:
    from send2trash import send2trash
except ImportError:
    send2trash = None

from scripts.lib.dynamic_prompts.element_ids import make_element_id

COPY_COLLECTION_ACTION = "copy collection"
LOAD_FILE_ACTION = "load file"
LOAD_TREE_ACTION = "load tree"
MESSAGE_PROCESSING_ACTION = "message processing"

logger = logging.getLogger(__name__)

wildcard_manager: WildcardManager


def get_collection_dirs() -> dict[str, Path]:
    """
    Get a mapping of name -> subdirectory path for the extension's collections/ directory.
    """
    from scripts.lib.dynamic_prompts.paths import get_extension_base_path

    collections_path = get_extension_base_path() / "collections"
    if not collections_path.is_dir():
        return {}

    return {
        str(pth.relative_to(collections_path)): pth
        for pth in collections_path.iterdir()
        if pth.is_dir()
    }


def initialize(manager: WildcardManager):
    global wildcard_manager
    wildcard_manager = manager
    script_callbacks.on_ui_tabs(on_ui_tabs)


def _format_node_for_json(
    wildcard_manager: WildcardManager,
    node: WildcardTreeNode,
) -> list[dict]:
    collections = [
        {
            "name": node.qualify_name(coll),
            "wrappedName": wildcard_manager.to_wildcard(node.qualify_name(coll)),
            "children": [],
        }
        for coll in sorted(node.collections)
    ]
    child_items = [
        {"name": name, "children": _format_node_for_json(wildcard_manager, child_node)}
        for name, child_node in sorted(node.child_nodes.items())
    ]
    return [*collections, *child_items]


def on_ui_tabs():
    escaped_dir = html.escape(str(wildcard_manager.path))
    help_html = f"""
    <div class="sddp-help sddp-wm-help">
        <ol class="sddp-wm-steps">
            <li>Copy a starter collection under <strong>Collection actions</strong> to populate your wildcard library.</li>
            <li>Select any file from the tree on the left to inspect or edit entries (one per line).</li>
            <li>Use the displayed <code class="sddp-help-code" title="Click to copy">__wildcard__</code> token directly inside your prompt.</li>
            <li>You can also place custom <code>.txt</code> files inside <code class="sddp-help-path">{escaped_dir}</code>.</li>
        </ol>
    </div>
    """

    with gr.Blocks() as wildcards_tab:
        gr.HTML(
            f"""
            <div class="sddp-wm-header">
                <div class="sddp-wm-title-group">
                    <span class="sddp-wm-title">Wildcards Manager</span>
                    <code class="sddp-help-path" title="{escaped_dir}">{escaped_dir}</code>
                </div>
                <span id="sddp-wildcard-count" class="sddp-wm-badge">Loading…</span>
            </div>
            """,
        )

        with gr.Row(elem_classes=["sddp-wm-layout"]):
            with gr.Column(
                scale=4,
                min_width=280,
                elem_classes=["sddp-wm-sidebar"],
            ):
                gr.Textbox(
                    placeholder="Search wildcards...",
                    elem_id=make_element_id("wildcard-search"),
                    label="",
                    show_label=False,
                    elem_classes=["sddp-wm-search"],
                )
                gr.HTML(
                    '<div class="sddp-tree-empty">Loading wildcards…</div>',
                    elem_id=make_element_id("wildcard-tree"),
                )
                with gr.Accordion(
                    "Collection actions",
                    open=False,
                    elem_classes=["sddp-sub-accordion"],
                ):
                    collection_dropdown = gr.Dropdown(
                        choices=sorted(get_collection_dirs()),
                        type="value",
                        label="Select a collection",
                    )
                    overwrite_checkbox = gr.Checkbox(
                        label="Overwrite existing",
                        value=False,
                    )
                    collection_copy_button = gr.Button(
                        "Copy collection",
                        scale=1,
                    )
                    with gr.Row(elem_classes=["sddp-wm-action-row"]):
                        refresh_wildcards_button = gr.Button(
                            "Refresh wildcards",
                            elem_id=make_element_id("wildcard-load-tree-button"),
                        )
                        delete_tree_button = gr.Button(
                            "Delete all wildcards",
                            elem_id=make_element_id("wildcard-delete-tree-button"),
                            elem_classes=["sddp-wm-danger-btn"],
                        )
                with gr.Accordion(
                    "Help",
                    open=False,
                    elem_classes=["sddp-sub-accordion"],
                ):
                    gr.HTML(help_html)
            with gr.Column(
                scale=8,
                min_width=360,
                elem_classes=["sddp-wm-editor-pane"],
            ):
                with gr.Row(elem_classes=["sddp-wm-editor-header"]):
                    gr.Textbox(
                        "",
                        elem_id=make_element_id("wildcard-file-name"),
                        interactive=False,
                        label="Wildcard token",
                        placeholder="Select a wildcard from the tree…",
                        scale=4,
                    )
                    save_button = gr.Button(
                        "Save wildcards",
                        variant="primary",
                        scale=1,
                        elem_id=make_element_id("wildcard-save-button"),
                    )
                gr.Textbox(
                    "",
                    elem_id=make_element_id("wildcard-file-editor"),
                    lines=18,
                    interactive=True,
                    label="Entries (one per line)",
                    placeholder="Select a wildcard file on the left to view or edit its entries...",
                )

        # Hidden scratch textboxes and button for communication with JS bits.
        client_to_server_message_textbox = gr.Textbox(
            "",
            elem_id=make_element_id("wildcard-c2s-message-textbox"),
            visible=False,
        )
        server_to_client_message_textbox = gr.Textbox(
            "",
            elem_id=make_element_id("wildcard-s2c-message-textbox"),
            visible=False,
        )
        client_to_server_message_action_button = gr.Button(
            "Action",
            elem_id=make_element_id("wildcard-c2s-action-button"),
            visible=False,
        )

        # Handle the frontend sending a message
        client_to_server_message_action_button.click(
            handle_message,
            inputs=[client_to_server_message_textbox],
            outputs=[server_to_client_message_textbox],
        )

        refresh_wildcards_button.click(
            refresh_wildcards_callback,
            inputs=[],
            outputs=[server_to_client_message_textbox],
        )

        delete_tree_button.click(
            delete_tree_callback,
            _js="SDDP.onDeleteTreeClick",
            inputs=[client_to_server_message_textbox],
            outputs=[server_to_client_message_textbox],
        )

        save_button.click(
            save_file_callback,
            _js="SDDP.onSaveFileClick",
            inputs=[client_to_server_message_textbox],
            outputs=[server_to_client_message_textbox],
        )

        collection_copy_button.click(
            copy_collection_callback,
            inputs=[overwrite_checkbox, collection_dropdown],
            outputs=[server_to_client_message_textbox],
        )

    return ((wildcards_tab, "Wildcards Manager", "sddp-wildcard-manager"),)


def create_payload(*, action: str, success: bool, **rest) -> str:
    return json.dumps(
        {
            "id": random.randint(0, 1000000),
            "action": action,
            "success": success,
            **rest,
        },
    )


def copy_collection_callback(overwrite_checkbox, collection):
    collection_paths = get_collection_dirs()
    if collection in collection_paths:
        collection_path = collection_paths[collection]
        for file in collection_path.glob("**/*"):
            if file.is_file():
                target_path = (
                    wildcard_manager.path
                    / collection
                    / file.relative_to(collection_path)
                )
                if not target_path.exists() or overwrite_checkbox:
                    target_path.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy(file, target_path)

        return refresh_wildcards_callback()

    return create_payload(
        action=COPY_COLLECTION_ACTION,
        success=False,
    )


def refresh_wildcards_callback():
    wildcard_manager.clear_cache()
    root = wildcard_manager.tree.root
    tree = _format_node_for_json(wildcard_manager, root)
    collection_count = len(list(root.walk_full_names()))
    return create_payload(
        action=LOAD_TREE_ACTION,
        success=True,
        tree=tree,
        collection_count=collection_count,
    )


def delete_tree_callback(confirm_delete):
    if confirm_delete == "True":
        if send2trash is not None:
            send2trash(wildcard_manager.path)
        else:
            shutil.rmtree(wildcard_manager.path)
        wildcard_manager.path.mkdir(parents=True, exist_ok=True)
        return refresh_wildcards_callback()
    return create_payload(action="delete tree", success=False)


def handle_message(event_str: str) -> str:
    try:
        event = json.loads(event_str)
        if event["action"] == LOAD_FILE_ACTION:
            return handle_load_wildcard(event)
        raise ValueError(f"Unknown event: {event}")
    except Exception as e:
        traceback.print_exc()
        return create_payload(
            action=MESSAGE_PROCESSING_ACTION,
            success=False,
            message=f"Error processing message: {e}",
        )


def handle_load_wildcard(event: dict) -> str:
    name = event["name"]
    wf = wildcard_manager.get_file(name)
    if isinstance(wf, WildcardTextFile):
        # For text files, just return the raw text.
        contents = wf.read_text()
        can_edit = True
    else:
        # Otherwise, return a preview of the values,
        # with a header to indicate that the file can't be edited.
        values = "\n".join(str(val) for val in wf.get_values())
        contents = f"# File can't be edited\n{values}"
        can_edit = False

    return create_payload(
        action=LOAD_FILE_ACTION,
        success=True,
        contents=contents,
        can_edit=can_edit,
        name=name,
        wrapped_name=wildcard_manager.to_wildcard(name),
    )


def save_file_callback(event_str: str):
    try:
        event = json.loads(event_str)
        wf = wildcard_manager.get_file(event["wildcard"]["name"])
        if isinstance(wf, WildcardTextFile):
            wf.write_text(event["contents"].strip())
        else:
            raise Exception("Can't save non-text files")
        wildcard_manager.clear_cache()
        return handle_load_wildcard({"name": event["wildcard"]["name"]})
    except Exception as e:
        logger.exception(e)
