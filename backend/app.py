from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
from empuxo_calculator import calculate_rankine_active_pressure, empuxo_result_to_dict

app = FastAPI(
    title="Visualizador de Empuxo em Muro de Arrimo",
    description="API para cálculo de empuxo em muros de arrimo usando teoria de Rankine"
)

# CORS para frontend local
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class EmpuxoRequest(BaseModel):
    H: float = Field(..., description="Altura do muro (m)", gt=0)
    beta: float = Field(default=0.0, description="Ângulo de inclinação do terrapleno (graus)", ge=-90, le=90)
    phi: float = Field(..., description="Ângulo de atrito interno do solo (graus)", gt=0, le=90)
    gamma: float = Field(..., description="Peso específico do solo (kN/m³)", gt=0)
    hw: float = Field(default=0.0, description="Nível d'água (m)", ge=0)
    gamma_w: float = Field(default=9.81, description="Peso específico da água (kN/m³)", gt=0)
    q: float = Field(default=0.0, description="Sobrecarga (kN/m²)", ge=0)

@app.get("/")
def root():
    return {"message": "API de Empuxo em Muros de Arrimo - Use POST /calculate para calcular"}

@app.post("/calculate")
def calculate_empuxo(request: EmpuxoRequest):
    try:
        result = calculate_rankine_active_pressure(
            H=request.H,
            beta=request.beta,
            phi=request.phi,
            gamma=request.gamma,
            hw=request.hw,
            gamma_w=request.gamma_w,
            q=request.q,
        )
        return empuxo_result_to_dict(result)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro no cálculo: {str(e)}")

@app.get("/example")
def get_example():
    """Retorna um exemplo de cálculo (caso de validação)"""
    request = EmpuxoRequest(
        H=4.0,
        beta=0.0,
        phi=30.0,
        gamma=18.0,
        hw=0.0,
        gamma_w=9.81,
        q=0.0
    )
    return calculate_empuxo(request)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
