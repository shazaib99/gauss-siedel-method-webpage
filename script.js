document.addEventListener('DOMContentLoaded', () => {
    const dimensionInput = document.getElementById('dimension');
    const generateBtn = document.getElementById('generate-matrix-btn');
    const matrixContainer = document.getElementById('matrix-input-container');
    const matrixGrid = document.getElementById('matrix-grid');
    const initialGuessGrid = document.getElementById('initial-guess-grid');
    const matrixForm = document.getElementById('matrix-form');
    const resultsContainer = document.getElementById('results-container');
    const finalSolutionDiv = document.getElementById('final-solution');
    const iterationTable = document.getElementById('iteration-table');
    const tableHead = iterationTable.querySelector('thead');
    const tableBody = iterationTable.querySelector('tbody');

    // Helper to get variable name
    function getVarName(index) {
        const vars = ['x', 'y', 'z', 'w'];
        return (index < vars.length) ? vars[index] : `x<sub>${index + 1}</sub>`;
    }

    // Generate Input Fields
    generateBtn.addEventListener('click', () => {
        const n = parseInt(dimensionInput.value);
        if (n < 2 || n > 10) {
            alert("Please choose a dimension between 2 and 10.");
            return;
        }

        matrixGrid.innerHTML = '';
        initialGuessGrid.innerHTML = '';

        // Generate Matrix Rows
        for (let i = 0; i < n; i++) {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'matrix-row';

            // Coefficients a[i][j]
            for (let j = 0; j < n; j++) {
                const input = document.createElement('input');
                input.type = 'number';
                input.step = 'any';
                input.className = 'matrix-input coefficient';
                input.name = `a-${i}-${j}`;
                input.placeholder = `a${i + 1}${j + 1}`;
                input.required = true;
                rowDiv.appendChild(input);

                // Add variable label
                const label = document.createElement('span');
                label.className = 'matrix-label';
                label.innerHTML = `${getVarName(j)} ${j < n - 1 ? '+' : '='}`;
                rowDiv.appendChild(label);
            }

            // Constant b[i]
            const bInput = document.createElement('input');
            bInput.type = 'number';
            bInput.step = 'any';
            bInput.className = 'matrix-input constant';
            bInput.name = `b-${i}`;
            bInput.placeholder = `b${i + 1}`;
            bInput.required = true;
            rowDiv.appendChild(bInput);

            matrixGrid.appendChild(rowDiv);

            // Initial Guess Inputs
            const guessInput = document.createElement('input');
            guessInput.type = 'number';
            guessInput.step = 'any';
            guessInput.className = 'matrix-input guess';
            guessInput.name = `x0-${i}`;
            guessInput.placeholder = `${getVarName(i)} init`;
            guessInput.value = 0; // Default to 0
            initialGuessGrid.appendChild(guessInput);
        }

        matrixContainer.classList.remove('hidden');
        resultsContainer.classList.add('hidden');
    });

    // Solve System
    matrixForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const n = parseInt(dimensionInput.value);
        const tolerance = parseFloat(document.getElementById('tolerance').value);
        const maxIter = parseInt(document.getElementById('max-iterations').value);

        // Parse Inputs
        const A = [];
        const b = [];
        const x = [];

        try {
            for (let i = 0; i < n; i++) {
                const row = [];
                for (let j = 0; j < n; j++) {
                    const val = parseFloat(document.querySelector(`input[name="a-${i}-${j}"]`).value);
                    if (isNaN(val)) throw new Error("Invalid coefficient input");
                    row.push(val);
                }
                A.push(row);

                const bVal = parseFloat(document.querySelector(`input[name="b-${i}"]`).value);
                if (isNaN(bVal)) throw new Error("Invalid constant input");
                b.push(bVal);

                const x0Val = parseFloat(document.querySelector(`input[name="x0-${i}"]`).value);
                x.push(isNaN(x0Val) ? 0 : x0Val);
            }
        } catch (err) {
            alert("Please ensure all fields are filled with valid numbers.");
            return;
        }

        // Check diagonal dominance warn
        if (!isDiagonallyDominant(A)) {
            alert("Warning: The matrix is not strictly diagonally dominant. The method may not converge.");
        }

        // Run Gauss-Seidel
        const solution = gaussSeidel(A, b, [...x], n, tolerance, maxIter);

        displayResults(solution, n);
    });

    function isDiagonallyDominant(A) {
        const n = A.length;
        for (let i = 0; i < n; i++) {
            let diag = Math.abs(A[i][i]);
            let sum = 0;
            for (let j = 0; j < n; j++) {
                if (i !== j) sum += Math.abs(A[i][j]);
            }
            if (diag <= sum) return false; // Strictly dominant check
        }
        return true;
    }

    function gaussSeidel(A, b, x, n, tol, maxIter) {
        const iterations = [];
        let converged = false;

        // Initial state logic for table (optional, usually start from iter 1)

        for (let k = 1; k <= maxIter; k++) {
            const xOld = [...x];
            let maxError = 0;

            for (let i = 0; i < n; i++) {
                let sum = 0;
                for (let j = 0; j < n; j++) {
                    if (j !== i) {
                        sum += A[i][j] * x[j]; // Uses updated x[j] if j < i (Gauss-Seidel feature)
                    }
                }

                if (A[i][i] === 0) {
                    return { error: `Division by zero at equation ${i + 1}. Reorder equations.` };
                }

                x[i] = (b[i] - sum) / A[i][i];

                // Calculate relative error for this variable
                if (x[i] !== 0) {
                    const error = Math.abs((x[i] - xOld[i]) / x[i]);
                    if (error > maxError) maxError = error;
                }
            }

            iterations.push({
                iter: k,
                values: [...x],
                error: maxError
            });

            if (maxError < tol) {
                converged = true;
                break;
            }
        }

        return {
            converged,
            finalX: x,
            iterations: iterations
        };
    }

    function displayResults(data, n) {
        if (data.error) {
            finalSolutionDiv.innerHTML = `<span style="color:red">Error: ${data.error}</span>`;
            resultsContainer.classList.remove('hidden');
            return;
        }

        // Format Solution
        let html = `<strong>${data.converged ? 'Converged' : 'Did not converge'} in ${data.iterations.length} iterations:</strong><br>`;
        html += data.finalX.map((val, i) => `${getVarName(i)} = ${val.toFixed(6)}`).join(', ');
        finalSolutionDiv.innerHTML = html;

        // Build Table
        // Headers
        let theadHtml = '<tr><th>Iteration (k)</th>';
        for (let i = 0; i < n; i++) theadHtml += `<th>${getVarName(i)}</th>`;
        theadHtml += '<th>Max Relative Error</th></tr>';
        tableHead.innerHTML = theadHtml;

        // Rows
        let tbodyHtml = '';
        data.iterations.forEach(row => {
            tbodyHtml += `<tr>
                <td>${row.iter}</td>
                ${row.values.map(v => `<td>${v.toPrecision(6)}</td>`).join('')}
                <td>${row.error.toExponential(4)}</td>
            </tr>`;
        });
        tableBody.innerHTML = tbodyHtml;

        resultsContainer.classList.remove('hidden');
        resultsContainer.scrollIntoView({ behavior: 'smooth' });
    }

});
