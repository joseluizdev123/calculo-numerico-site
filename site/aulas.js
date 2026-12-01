const AULAS = [
 {
  "id": "erros",
  "t": "Erros e ponto flutuante",
  "tema": "Erros",
  "d": "19 e 24/08",
  "r": "Erro absoluto, relativo e perda de significância.",
  "cad": [
   [
    "Aula 2",
    "Aula_02_Calculo_Numerico_Aluno.ipynb"
   ],
   [
    "Aula 3",
    "aula_03_calculo_numerico_aluno.ipynb"
   ]
  ],
  "ideia": [
   "Todo cálculo no computador usa um número finito de dígitos. O erro absoluto mede a distância até o valor de referência; o erro relativo compara essa distância com o tamanho do próprio valor, e por isso permite comparar grandezas diferentes.",
   "Quando se subtraem dois números muito próximos, os dígitos iguais se cancelam e sobra principalmente o erro de arredondamento. Esse é o cancelamento. A saída costuma ser reescrever a expressão para não fazer a subtração."
  ],
  "f": [
   "Eₐ = |x − x̃|",
   "Eᵣ = |x − x̃| / |x|",
   "1 − cos x = 2 sen²(x/2)"
  ],
  "ex": "Para x pequeno, (1 − cos x)/x² deve se aproximar de 0,5. A forma direta perde dígitos e chega a dar zero; a forma com seno continua correta.",
  "code": "import math\n\ndef direta(x):\n    return (1 - math.cos(x)) / x**2\n\ndef estavel(x):\n    return 2 * math.sin(x / 2)**2 / x**2\n\nfor x in [1e-1, 1e-3, 1e-5, 1e-7, 1e-9]:\n    print(f\"x = {x:.0e}   direta = {direta(x):.10f}   estável = {estavel(x):.10f}\")\n\nprint(\"0.1 + 0.2 == 0.3 ?\", 0.1 + 0.2 == 0.3)",
  "out": "x = 1e-01   direta = 0.4995834722   estável = 0.4995834722\nx = 1e-03   direta = 0.4999999583   estável = 0.4999999583\nx = 1e-05   direta = 0.5000000414   estável = 0.5000000000\nx = 1e-07   direta = 0.4996003611   estável = 0.5000000000\nx = 1e-09   direta = 0.0000000000   estável = 0.5000000000\n0.1 + 0.2 == 0.3 ? False",
  "cuidado": "Não compare números float com ==. Use uma tolerância, como em math.isclose.",
  "atv": [
   3
  ]
 },
 {
  "id": "bases",
  "t": "Bases numéricas",
  "tema": "Erros",
  "d": "31/08",
  "r": "Binário, octal, hexadecimal e complemento de 2.",
  "cad": [
   [
    "Aula 4",
    "Aula_4_Base_Numerica_Calculo_Numerico.ipynb"
   ]
  ],
  "ideia": [
   "Em qualquer base, cada algarismo vale ele mesmo vezes uma potência da base. Para converter um inteiro decimal, divide-se sucessivamente pela base e leem-se os restos de baixo para cima.",
   "Para inteiros negativos, o computador usa complemento de 2: inverte os bits e soma 1. Com 8 bits cabem os valores de −128 a 127; passar disso é overflow."
  ],
  "f": [
   "N = dₙbⁿ + … + d₁b + d₀",
   "−N → inverter os bits e somar 1"
  ],
  "ex": "45 ÷ 2 deixa os restos 1, 0, 1, 1, 0, 1. Lidos de baixo para cima: 101101₂ = 32 + 8 + 4 + 1 = 45.",
  "code": "def para_base(n, b):\n    simbolos = \"0123456789ABCDEF\"\n    restos = \"\"\n    while n > 0:\n        n, r = divmod(n, b)\n        restos = simbolos[r] + restos\n    return restos or \"0\"\n\nfor b in (2, 8, 16):\n    print(f\"45 na base {b:2d}: {para_base(45, b)}\")\n\nprint(\"-25 em 8 bits:\", format(-25 & 0xFF, \"08b\"))\nsoma = (90 + 60) & 0xFF\nprint(\"90 + 60 em 8 bits:\", soma - 256 if soma > 127 else soma, \"(overflow)\")",
  "out": "45 na base  2: 101101\n45 na base  8: 55\n45 na base 16: 2D\n-25 em 8 bits: 11100111\n90 + 60 em 8 bits: -106 (overflow)",
  "cuidado": "Muitos decimais simples, como 0,1, viram dízimas em binário. É daí que vem parte do erro de ponto flutuante.",
  "atv": [
   4
  ]
 },
 {
  "id": "bissecao",
  "t": "Bolzano e bisseção",
  "tema": "Raízes",
  "d": "09/09",
  "r": "Localizar uma raiz dividindo o intervalo ao meio.",
  "cad": [
   [
    "Aula de TVI e bisseção",
    "Aula_TVI_Bolzano_Bissecao_GeoGebra%281%29.ipynb"
   ]
  ],
  "ideia": [
   "Se f é contínua em [a, b] e f(a) e f(b) têm sinais opostos, o teorema de Bolzano garante ao menos uma raiz no intervalo. A bisseção corta o intervalo ao meio e fica com a metade em que o sinal muda.",
   "A cada passo a largura cai pela metade. Por isso dá para saber antes quantas iterações bastam para uma tolerância."
  ],
  "f": [
   "m = (a + b)/2",
   "n ≥ log₂((b − a)/ε)"
  ],
  "ex": "Para f(x) = cos x − x em [0, 1]: f(0) = 1 e f(1) ≈ −0,46. O sinal muda e a raiz é x ≈ 0,7391.",
  "code": "import math\n\ndef bissecao(f, a, b, tol):\n    assert f(a) * f(b) < 0, \"não há mudança de sinal\"\n    k = 0\n    while (b - a) / 2 > tol:\n        m = (a + b) / 2\n        k += 1\n        if f(m) == 0:\n            return m, k\n        if f(a) * f(m) < 0:\n            b = m\n        else:\n            a = m\n    return (a + b) / 2, k\n\nf = lambda x: math.cos(x) - x\nfor tol in (1e-2, 1e-4, 1e-8):\n    x, k = bissecao(f, 0, 1, tol)\n    print(f\"tol = {tol:.0e}   raiz = {x:.9f}   |f| = {abs(f(x)):.1e}   iterações = {k}\")",
  "out": "tol = 1e-02   raiz = 0.742187500   |f| = 5.2e-03   iterações = 6\ntol = 1e-04   raiz = 0.739074707   |f| = 1.7e-05   iterações = 13\ntol = 1e-08   raiz = 0.739085130   |f| = 4.7e-09   iterações = 26",
  "cuidado": "A mudança de sinal não basta: 1/(x − 1) muda de sinal em [0, 2] e não tem raiz, porque não é contínua.",
  "atv": []
 },
 {
  "id": "ponto-fixo",
  "t": "Ponto fixo e método babilônico",
  "tema": "Raízes",
  "d": "14/09",
  "r": "Repetir x = g(x) até parar de mudar.",
  "cad": [
   [
    "Aula 5",
    "Aula_5_Introducao_Ponto_Fixo_Babilonico.ipynb"
   ]
  ],
  "ideia": [
   "Um ponto fixo de g é um valor em que g(x) = x. Repetindo xₖ₊₁ = g(xₖ), a sequência converge perto do ponto fixo quando |g′| é menor que 1 ali.",
   "O método babilônico calcula √S pela média entre uma estimativa e S dividido por ela: se uma está acima da raiz, a outra está abaixo."
  ],
  "f": [
   "xₖ₊₁ = g(xₖ)",
   "xₖ₊₁ = ½ (xₖ + S/xₖ)",
   "|g′(x*)| < 1"
  ],
  "ex": "Para √37 com x₀ = 6: x₁ = ½(6 + 37/6) = 6,08333… e x₂ já acerta seis casas decimais.",
  "code": "import math\n\ndef babilonico(S, x, tol=1e-12, maximo=50):\n    for k in range(1, maximo + 1):\n        novo = (x + S / x) / 2\n        print(f\"k = {k}   x = {novo:.12f}   passo = {abs(novo - x):.1e}   resíduo = {abs(novo**2 - S):.1e}\")\n        if abs(novo - x) < tol:\n            return novo\n        x = novo\n\nraiz = babilonico(37, 6)\nprint(\"diferença para math.sqrt:\", abs(raiz - math.sqrt(37)))",
  "out": "k = 1   x = 6.083333333333   passo = 8.3e-02   resíduo = 6.9e-03\nk = 2   x = 6.082762557078   passo = 5.7e-04   resíduo = 3.3e-07\nk = 3   x = 6.082762530298   passo = 2.7e-08   resíduo = 7.1e-15\nk = 4   x = 6.082762530298   passo = 0.0e+00   resíduo = 7.1e-15\ndiferença para math.sqrt: 8.881784197001252e-16",
  "cuidado": "Passo pequeno e resíduo pequeno são critérios diferentes. O mais seguro é acompanhar os dois e limitar as iterações.",
  "atv": []
 },
 {
  "id": "newton",
  "t": "Newton e secantes",
  "tema": "Raízes",
  "d": "23/09",
  "r": "Seguir a reta tangente, ou a secante, até a raiz.",
  "cad": [
   [
    "Aula 8",
    "Aula_8_Newton_Secantes_Calculo_Numerico.ipynb"
   ]
  ],
  "ideia": [
   "O método de Newton troca a curva pela reta tangente e usa o ponto em que ela corta o eixo x como próxima estimativa. Perto de uma raiz simples, o número de dígitos corretos quase dobra a cada passo.",
   "O método das secantes não precisa da derivada: estima a inclinação com os dois últimos pontos. O babilônico é o método de Newton aplicado a x² − S."
  ],
  "f": [
   "xₖ₊₁ = xₖ − f(xₖ)/f′(xₖ)",
   "xₖ₊₁ = xₖ − f(xₖ)(xₖ − xₖ₋₁)/(f(xₖ) − f(xₖ₋₁))"
  ],
  "ex": "Para cos x − x com x₀ = 1, Newton chega a 0,739085133 em poucas iterações.",
  "code": "import math\n\nf  = lambda x: math.cos(x) - x\ndf = lambda x: -math.sin(x) - 1\n\ndef newton(x, tol=1e-10):\n    for k in range(1, 51):\n        novo = x - f(x) / df(x)\n        if abs(novo - x) < tol:\n            return novo, k\n        x = novo\n\ndef secantes(a, b, tol=1e-10):\n    for k in range(1, 51):\n        novo = b - f(b) * (b - a) / (f(b) - f(a))\n        if abs(novo - b) < tol:\n            return novo, k\n        a, b = b, novo\n\nprint(\"Newton   : raiz = %.12f em %d iterações\" % newton(1.0))\nprint(\"Secantes : raiz = %.12f em %d iterações\" % secantes(0.0, 1.0))",
  "out": "Newton   : raiz = 0.739085133215 em 5 iterações\nSecantes : raiz = 0.739085133215 em 6 iterações",
  "cuidado": "Newton falha se a derivada se anula. Em x² − 2 com x₀ = 0, a tangente é horizontal e nunca corta o eixo.",
  "atv": []
 },
 {
  "id": "gauss-lu",
  "t": "Eliminação de Gauss e LU",
  "tema": "Sistemas lineares",
  "d": "30/09",
  "r": "Escalonar, pivotear e fatorar A = LU.",
  "cad": [
   [
    "Sistemas lineares, Gauss e LU",
    "Sistemas_Lineares_Gauss_LU.ipynb"
   ]
  ],
  "ideia": [
   "A eliminação de Gauss zera os termos abaixo de cada pivô e depois resolve de baixo para cima. O pivoteamento parcial troca linhas para dividir pelo maior valor da coluna, o que evita pivôs nulos ou muito pequenos.",
   "A fatoração LU guarda os multiplicadores em L. Vale a pena quando a mesma matriz A aparece com vários vetores b: fatora-se uma vez e fazem-se só duas substituições para cada b."
  ],
  "f": [
   "mᵢₖ = aᵢₖ/aₖₖ",
   "Lᵢ ← Lᵢ − mᵢₖ Lₖ",
   "A = LU,  Ly = b,  Ux = y"
  ],
  "ex": "No sistema do exemplo, m₂₁ = −1,5, m₃₁ = −1 e m₃₂ = 4, com solução (2, 3, −1).",
  "code": "import numpy as np\n\ndef lu(A):\n    U = A.astype(float).copy()\n    n = len(U)\n    L = np.eye(n)\n    for k in range(n - 1):\n        for i in range(k + 1, n):\n            L[i, k] = U[i, k] / U[k, k]\n            U[i, k:] -= L[i, k] * U[k, k:]\n    return L, U\n\nA = np.array([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]])\nb = np.array([8, -11, -3])\nL, U = lu(A)\ny = np.zeros(3)\nfor i in range(3):\n    y[i] = b[i] - L[i, :i] @ y[:i]\nx = np.zeros(3)\nfor i in reversed(range(3)):\n    x[i] = (y[i] - U[i, i+1:] @ x[i+1:]) / U[i, i]\nprint(\"L =\", L.tolist())\nprint(\"U =\", U.tolist())\nprint(\"x =\", x.tolist())\nprint(\"resíduo =\", np.abs(A @ x - b).max())",
  "out": "L = [[1.0, 0.0, 0.0], [-1.5, 1.0, 0.0], [-1.0, 4.0, 1.0]]\nU = [[2.0, 1.0, -1.0], [0.0, 0.5, 0.5], [0.0, 0.0, -1.0]]\nx = [2.0, 3.0, -1.0]\nresíduo = 0.0",
  "cuidado": "Esta versão não troca linhas, então falha com pivô nulo. O numpy.linalg.solve usa LU com pivoteamento parcial.",
  "atv": [
   5,
   6
  ]
 },
 {
  "id": "sor",
  "t": "Gauss-Seidel e SOR",
  "tema": "Sistemas lineares",
  "d": "04/11",
  "r": "Resolver por iterações e acelerar com ω.",
  "cad": [
   [
    "Método SOR",
    "Aula_Metodo_SOR_Calculo_Numerico.ipynb"
   ]
  ],
  "ideia": [
   "Gauss-Seidel isola cada incógnita e usa na hora os valores que acabou de calcular. Se a matriz é estritamente diagonal dominante, converge para qualquer chute inicial.",
   "O SOR anda uma fração ω do passo proposto por Gauss-Seidel. Com ω = 1 é o próprio Gauss-Seidel; com ω entre 1 e 2 pode acelerar, dependendo da matriz."
  ],
  "f": [
   "xᵢ ← (1 − ω) xᵢ + ω (bᵢ − Σ aᵢⱼxⱼ)/aᵢᵢ"
  ],
  "ex": "Sistema do balanço térmico da atividade 6, com solução (5, 5, 5).",
  "code": "import numpy as np\n\ndef sor(A, b, w, tol=1e-10, maximo=500):\n    x = np.zeros(len(b))\n    for k in range(1, maximo + 1):\n        antigo = x.copy()\n        for i in range(len(b)):\n            s = A[i] @ x - A[i, i] * x[i]\n            x[i] = (1 - w) * x[i] + w * (b[i] - s) / A[i, i]\n        if np.abs(x - antigo).max() < tol:\n            return x, k\n    return x, maximo\n\nA = np.array([[4., -1, 0], [-1, 4, -1], [0, -1, 3]])\nb = np.array([15., 10, 10])\nfor w in (0.6, 0.8, 1.0, 1.05, 1.2, 1.5):\n    x, k = sor(A, b, w)\n    print(f\"w = {w:.2f}   iterações = {k:3d}   x = {np.round(x, 6).tolist()}\")",
  "out": "w = 0.60   iterações =  45   x = [5.0, 5.0, 5.0]\nw = 0.80   iterações =  28   x = [5.0, 5.0, 5.0]\nw = 1.00   iterações =  15   x = [5.0, 5.0, 5.0]\nw = 1.05   iterações =  11   x = [5.0, 5.0, 5.0]\nw = 1.20   iterações =  18   x = [5.0, 5.0, 5.0]\nw = 1.50   iterações =  38   x = [5.0, 5.0, 5.0]",
  "cuidado": "Um ω maior não é sempre melhor: passando do valor ótimo, o número de iterações volta a subir.",
  "atv": [
   7
  ]
 },
 {
  "id": "cholesky",
  "t": "Decomposição de Cholesky",
  "tema": "Sistemas lineares",
  "d": "09/11",
  "r": "Fatorar A = LLᵀ quando A é simétrica definida positiva.",
  "cad": [
   [
    "Cholesky",
    "Aula_Cholesky_Calculo_Numerico.ipynb"
   ]
  ],
  "ideia": [
   "Se A é simétrica e definida positiva, existe uma única L triangular inferior, com diagonal positiva, tal que A = LLᵀ. Custa cerca de metade da LU.",
   "Pelo critério de Sylvester, uma matriz simétrica é definida positiva quando todos os menores principais líderes são positivos."
  ],
  "f": [
   "lⱼⱼ = √(aⱼⱼ − Σ lⱼₖ²)",
   "lᵢⱼ = (aᵢⱼ − Σ lᵢₖ lⱼₖ)/lⱼⱼ"
  ],
  "ex": "Para A = [[4, 2, 2], [2, 5, 3], [2, 3, 6]], os menores são 4, 16 e 64: todos positivos, então Cholesky se aplica.",
  "code": "import numpy as np\n\ndef cholesky(A):\n    n = len(A)\n    L = np.zeros((n, n))\n    for j in range(n):\n        L[j, j] = np.sqrt(A[j, j] - L[j, :j] @ L[j, :j])\n        for i in range(j + 1, n):\n            L[i, j] = (A[i, j] - L[i, :j] @ L[j, :j]) / L[j, j]\n    return L\n\nA = np.array([[4., 2, 2], [2, 5, 3], [2, 3, 6]])\nprint(\"menores:\", [round(float(np.linalg.det(A[:k, :k])), 6) for k in (1, 2, 3)])\nL = cholesky(A)\nprint(\"L =\", np.round(L, 6).tolist())\nprint(\"maior erro em L L^T - A:\", np.abs(L @ L.T - A).max())",
  "out": "menores: [4.0, 16.0, 64.0]\nL = [[2.0, 0.0, 0.0], [1.0, 2.0, 0.0], [1.0, 1.0, 2.0]]\nmaior erro em L L^T - A: 0.0",
  "cuidado": "Se aparecer um número negativo dentro da raiz, a matriz não é definida positiva e o método não serve.",
  "atv": []
 },
 {
  "id": "lagrange",
  "t": "Interpolação de Lagrange",
  "tema": "Interpolação",
  "d": "11/11",
  "r": "O polinômio único que passa por todos os pontos.",
  "cad": [
   [
    "Lagrange",
    "Aula_Interpolacao_Lagrange_Calculo_Numerico%287%29.ipynb"
   ],
   [
    "Atividade explanatória",
    "Atividade_Explanatoria_Interpolacao_Polinomial.ipynb"
   ]
  ],
  "ideia": [
   "Por n + 1 pontos com abscissas distintas passa um único polinômio de grau no máximo n. Lagrange o escreve como soma de bases: cada Lᵢ vale 1 no seu nó e 0 em todos os outros.",
   "Interpolar é estimar dentro do intervalo dos dados. Fora dele é extrapolar, e nada nos dados garante o resultado."
  ],
  "f": [
   "P(x) = Σ yᵢ Lᵢ(x)",
   "Lᵢ(x) = Π (x − xⱼ)/(xᵢ − xⱼ),  j ≠ i"
  ],
  "ex": "Pelos pontos (−2, 9), (−1, 4), (0, 1) e (1, 0) passa P(x) = x² − 2x + 1.",
  "code": "def lagrange(X, Y, x):\n    total = 0.0\n    for i in range(len(X)):\n        base = 1.0\n        for j in range(len(X)):\n            if j != i:\n                base *= (x - X[j]) / (X[i] - X[j])\n        total += Y[i] * base\n    return total\n\nX, Y = [-2, -1, 0, 1], [9, 4, 1, 0]\nfor x in (-1.5, -0.5, 0.5, 2.0):\n    tipo = \"interpolação\" if min(X) <= x <= max(X) else \"extrapolação\"\n    print(f\"P({x:4.1f}) = {lagrange(X, Y, x):.4f}   {tipo}\")",
  "out": "P(-1.5) = 6.2500   interpolação\nP(-0.5) = 2.2500   interpolação\nP( 0.5) = 0.2500   interpolação\nP( 2.0) = 1.0000   extrapolação",
  "cuidado": "O polinômio é global: mudar um único ponto altera a curva inteira.",
  "atv": [
   8
  ]
 },
 {
  "id": "splines",
  "t": "Newton, splines e Runge",
  "tema": "Interpolação",
  "d": "16 e 18/11",
  "r": "Diferenças divididas e interpolação por partes.",
  "cad": [
   [
    "Continuação da interpolação",
    "Continuacao_Interpolacao_Calculo_Numerico%282%29.ipynb"
   ],
   [
    "Tarefa de erros",
    "Tarefa_Interpolacao_Erros.ipynb"
   ]
  ],
  "ideia": [
   "A forma de Newton usa diferenças divididas. É o mesmo polinômio de Lagrange, com uma vantagem: um ponto novo só acrescenta um termo, sem refazer a conta.",
   "Com muitos nós igualmente espaçados, o polinômio pode oscilar nas pontas (fenômeno de Runge). A spline cúbica usa um polinômio de grau 3 em cada trecho, com emendas suaves, e em geral não sofre com isso."
  ],
  "f": [
   "f[xᵢ, xⱼ] = (f[xⱼ] − f[xᵢ])/(xⱼ − xᵢ)",
   "P(x) = f[x₀] + f[x₀,x₁](x − x₀) + …"
  ],
  "ex": "Função de Runge 1/(1 + 25x²) em [−1, 1]: com mais nós, o erro do polinômio cresce e o da spline cai.",
  "code": "import numpy as np\nfrom scipy.interpolate import BarycentricInterpolator, CubicSpline\n\ndef diferencas_divididas(x, y):\n    c = np.array(y, float)\n    for k in range(1, len(x)):\n        c[k:] = (c[k:] - c[k-1:-1]) / (x[k:] - x[:-k])\n    return c\n\nx = np.array([0., 1, 2, 3])\nprint(\"coeficientes de Newton:\", np.round(diferencas_divididas(x, [1.2, 2, 2.7, 4.1]), 6).tolist())\n\nf = lambda t: 1 / (1 + 25 * t**2)\nt = np.linspace(-1, 1, 5001)\nfor n in (5, 9, 15):\n    nos = np.linspace(-1, 1, n)\n    e1 = np.abs(BarycentricInterpolator(nos, f(nos))(t) - f(t)).max()\n    e2 = np.abs(CubicSpline(nos, f(nos), bc_type=\"natural\")(t) - f(t)).max()\n    print(f\"{n:2d} nós   erro do polinômio = {e1:.4f}   erro da spline = {e2:.4f}\")",
  "out": "coeficientes de Newton: [1.2, 0.8, -0.05, 0.133333]\n 5 nós   erro do polinômio = 0.4384   erro da spline = 0.2793\n 9 nós   erro do polinômio = 1.0452   erro da spline = 0.0561\n15 nós   erro do polinômio = 7.1948   erro da spline = 0.0025",
  "cuidado": "Com dados ruidosos, passar por todos os pontos copia o ruído. Nesse caso, regressão ou spline de suavização são mais adequadas.",
  "atv": [
   9
  ]
 },
 {
  "id": "integracao",
  "t": "Integração numérica",
  "tema": "Integração",
  "d": "23/11",
  "r": "Ponto médio, trapézios e Simpson.",
  "cad": [
   [
    "Integração numérica",
    "Integracao_Numerica_Aula_Calculo_Numerico.ipynb"
   ]
  ],
  "ideia": [
   "A integral é aproximada somando áreas simples: retângulos no ponto médio, trapézios ou arcos de parábola (Simpson 1/3, que exige n par).",
   "Para funções suaves, dobrar n divide o erro por cerca de 4 no ponto médio e nos trapézios, e por cerca de 16 em Simpson."
  ],
  "f": [
   "M = h Σ f(mᵢ)",
   "T = h/2 [f₀ + 2Σfᵢ + fₙ]",
   "S = h/3 [f₀ + 4Σímpares + 2Σpares + fₙ]"
  ],
  "ex": "A integral de sen x de 0 a π vale exatamente 2.",
  "code": "import numpy as np\n\ndef medio(f, a, b, n):\n    h = (b - a) / n\n    return h * f(a + h * (np.arange(n) + 0.5)).sum()\n\ndef trapezios(f, a, b, n):\n    y = f(np.linspace(a, b, n + 1))\n    return (b - a) / n * (y.sum() - (y[0] + y[-1]) / 2)\n\ndef simpson(f, a, b, n):\n    y = f(np.linspace(a, b, n + 1))\n    return (b - a) / n / 3 * (y[0] + 4 * y[1:-1:2].sum() + 2 * y[2:-1:2].sum() + y[-1])\n\nfor n in (2, 4, 8, 16):\n    e = [abs(m(np.sin, 0, np.pi, n) - 2) for m in (medio, trapezios, simpson)]\n    print(f\"n = {n:2d}   erro: médio = {e[0]:.2e}   trapézios = {e[1]:.2e}   Simpson = {e[2]:.2e}\")",
  "out": "n =  2   erro: médio = 2.21e-01   trapézios = 4.29e-01   Simpson = 9.44e-02\nn =  4   erro: médio = 5.23e-02   trapézios = 1.04e-01   Simpson = 4.56e-03\nn =  8   erro: médio = 1.29e-02   trapézios = 2.58e-02   Simpson = 2.69e-04\nn = 16   erro: médio = 3.22e-03   trapézios = 6.43e-03   Simpson = 1.66e-05",
  "cuidado": "Em dados tabelados não dá para escolher n à vontade. Confira também se o espaçamento é constante antes de usar Simpson.",
  "atv": []
 }
];
