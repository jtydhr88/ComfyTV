from ._common import *

class Director3DStage(io.ComfyNode):

    @classmethod
    def define_schema(cls):
        return io.Schema(
            node_id="ComfyTV.Director3DStage",
            display_name="3D Director",
            category="ComfyTV/Input",
            inputs=[
                _project_id_input(),
                _parent_output_id_input(),
                io.MultiType.Input("panorama", [COMFYTV_IMAGE, COMFYTV_PANORAMA], optional=True,
                                   tooltip="A 360° panorama used as the scene's backdrop."),
                io.String.Input("cover", default="",
                                socketless=True, extra_dict={"hidden": True},
                                tooltip="Internal — /view URL of the scene's cover picture."),
                io.String.Input("video", default="",
                                socketless=True, extra_dict={"hidden": True},
                                tooltip="Internal — /view URL of the last exported video."),
            ],
            outputs=[
                COMFYTV_IMAGE.Output("image"),
                COMFYTV_VIDEO.Output("video"),
            ],
            is_output_node=True,
            hidden=[io.Hidden.unique_id],
        )

    @classmethod
    def execute(cls, project_id="", parent_output_id=0, panorama=None, cover="", video=""):
        if video:
            _persist(cls=cls, project_id=project_id, output_type='video', payload_url=video,
                     parent_output_id=parent_output_id)
        return _stage_emit_auto(cls, project_id=project_id, payload_str=cover or "",
                                parent_output_id=parent_output_id, extra_outputs=[video or ""])
