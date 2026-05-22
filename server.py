from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List

from physics import analyze_joints, max_payload
from arm_config import Gripper

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class GripperIn(BaseModel):
    servo_mass: float
    gripper_mass: float
    gripper_length: float


class JointIn(BaseModel):
    motor_torque: float
    motor_mass: float
    arm_length: float
    arm_mass: float
    gear_mass: float
    gear_type: str
    efficiency: float
    angle: float = 0.0
    n_lobes: Optional[int] = None
    n_rollers: Optional[int] = None
    n_ring: Optional[int] = None
    n_sun: Optional[int] = None
    n_teeth: Optional[int] = None


class AnalyzeRequest(BaseModel):
    joints: List[JointIn]
    load_mass: float
    gripper: Optional[GripperIn] = None


@app.post("/analyze")
def analyze(req: AnalyzeRequest):
    joints = []
    for j in req.joints:
        d = j.model_dump()
        # Fill defaults for gear params so make_drive doesn't get None
        if d["gear_type"] == "cycloidal":
            d["n_lobes"] = d["n_lobes"] or 21
            d["n_rollers"] = d["n_rollers"] or 22
        elif d["gear_type"] == "planetary":
            d["n_ring"] = d["n_ring"] or 72
            d["n_sun"] = d["n_sun"] or 24
        elif d["gear_type"] == "harmonic":
            d["n_teeth"] = d["n_teeth"] or 100
        joints.append(d)

    gripper = None
    if req.gripper:
        gripper = Gripper(
            servo_mass=req.gripper.servo_mass,
            gripper_mass=req.gripper.gripper_mass,
            gripper_length=req.gripper.gripper_length,
        )

    try:
        joint_results = analyze_joints(joints, req.load_mass, gripper=gripper)
        payload_results = max_payload(joints, req.load_mass, gripper=gripper)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    import math
    for r in payload_results["per_joint"]:
        if r["max_load"] == float('inf') or math.isinf(r["max_load"]):
            r["max_load"] = None

    return {"joints": joint_results, "payload": payload_results}
