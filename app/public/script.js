
const API_URL = '/api/tasks';

const taskList = document.getElementById('task-list');
const taskForm = document.getElementById('task-form');
const taskTitle = document.getElementById('task-title');
const errorMessage = document.getElementById('error-message');

// Communication avec l'API
async function request(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        }
    });

    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Erreur HTTP ${response.status}`);
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

// Gestion des erreurs
async function execute(action) {
    errorMessage.textContent = '';

    try {
        await action();
    } catch (error) {
        errorMessage.textContent = error.message;
    }
}

// Affichage des statistiques
function updateStats(tasks) {
    document.getElementById('total').textContent = tasks.length;

    document.getElementById('pending').textContent =
        tasks.filter(task => !task.terminee).length;

    document.getElementById('completed').textContent =
        tasks.filter(task => task.terminee).length;
}

// Affichage des tâches
async function loadTasks() {
    const tasks = await request(API_URL);

    taskList.replaceChildren();
    updateStats(tasks);

    if (tasks.length === 0) {
        const message = document.createElement('li');
        message.className = 'empty-message';
        message.textContent = 'Aucune tâche pour le moment.';
        taskList.appendChild(message);
    }

    tasks.forEach(task => {
        const li = document.createElement('li');

        li.className = task.terminee
            ? 'task completed'
            : 'task';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.terminee;
        checkbox.setAttribute('aria-label', 'Terminer la tâche');

        checkbox.addEventListener('change', () => {
            execute(async () => {
                try {
                    await updateTask(
                        task.id,
                        task.titre,
                        checkbox.checked
                    );
                } catch (error) {
                    checkbox.checked = task.terminee;
                    throw error;
                }
            });
        });

        const content = document.createElement('div');
        content.className = 'task-content';

        const title = document.createElement('span');
        title.className = 'task-title';
        title.textContent = task.titre;

        const date = document.createElement('small');
        date.textContent = new Date(
            task.date_creation
        ).toLocaleString('fr-FR');

        content.append(title, date);

        const editButton = document.createElement('button');
        editButton.className = 'edit-button';
        editButton.textContent = 'Modifier';

        editButton.addEventListener('click', () => {
            const newTitle = prompt(
                'Modifier la tâche :',
                task.titre
            );

            if (newTitle && newTitle.trim()) {
                execute(() => updateTask(
                    task.id,
                    newTitle.trim(),
                    task.terminee
                ));
            }
        });

        const deleteButton = document.createElement('button');
        deleteButton.className = 'delete-button';
        deleteButton.textContent = 'Supprimer';

        deleteButton.addEventListener('click', () => {
            if (confirm('Supprimer cette tâche ?')) {
                execute(() => deleteTask(task.id));
            }
        });

        li.append(
            checkbox,
            content,
            editButton,
            deleteButton
        );

        taskList.appendChild(li);
    });

    await loadHostname();
}

// Création d'une tâche
taskForm.addEventListener('submit', event => {
    event.preventDefault();

    const titre = taskTitle.value.trim();

    if (!titre) return;

    execute(async () => {
        await request(API_URL, {
            method: 'POST',
            body: JSON.stringify({ titre })
        });

        taskTitle.value = '';
        await loadTasks();
    });
});

// Modification d'une tâche
async function updateTask(id, titre, terminee) {
    await request(`${API_URL}/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ titre, terminee })
    });

    await loadTasks();
}

// Suppression d'une tâche
async function deleteTask(id) {
    await request(`${API_URL}/${id}`, {
        method: 'DELETE'
    });

    await loadTasks();
}

// Affichage du nom du Pod
async function loadHostname() {
    try {
        const data = await request('/api/info', {
            cache: 'no-store'
        });

        document.getElementById('hostname').textContent =
            data.hostname;
    } catch {
        document.getElementById('hostname').textContent =
            'Indisponible';
    }
}

// Initialisation
loadHostname();
execute(loadTasks);
