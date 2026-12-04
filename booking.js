
// Get HTML elements
const buttons = document.querySelectorAll('.add-service');
const cart = new Map();
const date = document.getElementById('date');
const hourSelect = document.getElementById('time-hour');
const minuteSelect = document.getElementById('time-minute');
const form = document.getElementById('booking-form');
const confirmation = document.getElementById('confirmation');

// Prevent customers from selecting past dates
const today = new Date();

date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

// Show only business hours for the selected weekday
function updateTimeHours() {

    hourSelect.replaceChildren(new Option('Select hour', ''));
    minuteSelect.replaceChildren(new Option('Select minutes', ''));
    minuteSelect.disabled = true;

    if (!date.value) {
        hourSelect.disabled = true;
        return;
    }

    const weekday = new Date(date.value + 'T12:00:00').getDay();
    const closingHour = weekday <= 1 ? 18 : 19;

    hourSelect.disabled = false;

    for (let hour = 8; hour <= closingHour; hour++) {
        const displayHour = hour % 12 || 12;
        const period = hour < 12 ? 'AM' : 'PM';

        hourSelect.append(
            new Option(`${displayHour} ${period}`, String(hour))
        );
    }
}

// Offer quarter-hour choices, stopping exactly at closing time
function updateTimeMinutes() {

    minuteSelect.replaceChildren(new Option('Select minutes', ''));

    if (!hourSelect.value) {
        minuteSelect.disabled = true;
        return;
    }

    const weekday = new Date(date.value + 'T12:00:00').getDay();
    const closingHour = weekday <= 1 ? 18 : 19;
    const lastMinute = Number(hourSelect.value) === closingHour ? 0 : 45;

    for (let minute = 0; minute <= lastMinute; minute += 15) {
        const displayMinute = String(minute).padStart(2, '0');

        minuteSelect.append(
            new Option(displayMinute, displayMinute)
        );
    }

    minuteSelect.disabled = false;
}

date.addEventListener('change', updateTimeHours);
hourSelect.addEventListener('change', updateTimeMinutes);
updateTimeHours();

// Update the appointment summary
function updateCart() {

    const list = document.getElementById('selected-services');

    list.replaceChildren();

    let price = 0;
    let duration = 0;

    for (const [button, service] of cart) {

        price += service.price;
        duration += service.duration;

        const li = document.createElement('li');
        const text = document.createElement('span');

        text.textContent = `${service.name} — $${service.price} (${service.duration} mins)`;

        // Create Remove button
        const remove = document.createElement('button');

        remove.type = 'button';
        remove.textContent = 'Remove';

        remove.setAttribute(
            'aria-label',
            `Remove ${service.name}`
        );

        remove.addEventListener('click', () => {
            toggleService(button);
        });

        li.append(text, remove);
        list.append(li);
    }

    // Update total price and duration
    document.getElementById('empty-cart').hidden =
        cart.size > 0;

    document.getElementById('total-price').textContent =
        price.toFixed(2);

    document.getElementById('total-duration').textContent =
        duration;

    confirmation.textContent = '';
}

// Add or remove a service
function toggleService(button) {

    if (cart.has(button)) {

        cart.delete(button);

    } else {

        const category = button.closest('.category')
            .querySelector('.category-title')
            .textContent.trim();

        const name = button.closest('details.services')
            .querySelector('strong')
            .textContent.trim();

        cart.set(button, {

            name: category === 'Threading'
                ? `${name} (Threading category)`
                : name,

            price: Number(button.dataset.price),

            duration: Number(button.dataset.duration),

            facial: category.startsWith('Facial')

        });
    }

    // Change button text when selected
    button.textContent = cart.has(button)
        ? '✓ Added — Remove'
        : '+ Add to Appointment';

    button.setAttribute(
        'aria-pressed',
        String(cart.has(button))
    );

    updateCart();
}

// Make all Add to Appointment buttons clickable
buttons.forEach(button => {

    button.addEventListener('click', () => {
        toggleService(button);
    });

});

// Clear old confirmation when form changes
form.addEventListener('input', () => {
    confirmation.textContent = '';
});

// Handle appointment submission
form.addEventListener('submit', event => {

    event.preventDefault();

    // Require at least one service
    if (!cart.size) {

        confirmation.textContent =
            'Please add at least one service.';

        return;
    }

    // Check the selected day of the week
    const weekday = new Date(
        date.value + 'T12:00:00'
    ).getDay();

    // Facials are only available Sunday-Wednesday
    if (
        [...cart.values()].some(s => s.facial)
        && weekday > 3
    ) {

        confirmation.textContent =
            'Facials are available Sunday through Wednesday. Please choose another date.';

        return;
    }

    const name = document.getElementById('name').value;

    const hour = Number(hourSelect.value);
    const minute = minuteSelect.value;
    const appointmentTime =
        `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;

    const services = [...cart.values()]
        .map(s => s.name)
        .join(', ');

    // Display appointment confirmation
    confirmation.textContent =
        `Thank you, ${name}! Your selection: ${services}
        on ${date.value} at ${appointmentTime}.
        Demo only — no appointment has been booked.`;

});

// Initialize appointment summary
updateCart();
