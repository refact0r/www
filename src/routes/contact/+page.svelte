<script>
	import Arrow from '#lib/components/Arrow.svelte';
	import DiscordIcon from '~icons/ph/discord-logo';
	import EmailIcon from '~icons/ph/envelope';
	import CopyIcon from '~icons/ph/copy';
	import CheckIcon from '~icons/ph/check';

	let status = $state('submit ->');
	let submitting = false;
	let announcement = $state('');
	let emailCopied = $state(false);
	let discordCopied = $state(false);

	// assembled at runtime so the address never appears in the static HTML
	// eslint-disable-next-line svelte/prefer-writable-derived
	let email = $state('');
	$effect(() => {
		email = ['hello', 'refact0r.dev'].join('@');
	});

	const handleSubmit = async (data) => {
		data.preventDefault();
		if (submitting) return;

		submitting = true;
		status = 'submitting...';
		const formData = new FormData(data.currentTarget);
		const object = Object.fromEntries(formData);
		object.access_key = 'e2076be5-0774-40df-b59a-4faead3fa269';
		const json = JSON.stringify(object);

		try {
			const response = await fetch('https://api.web3forms.com/submit', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Accept: 'application/json'
				},
				body: json
			});

			const result = await response.json();
			if (!result.success) throw new Error(result.message);
			status = 'message sent!';
			announcement = 'message sent';
		} catch {
			status = 'failed to send. retry ->';
			announcement = 'message failed to send. please try again.';
		} finally {
			submitting = false;
		}
	};

	const copyEmail = async () => {
		await navigator.clipboard.writeText(email);
		emailCopied = true;
		announcement = 'email copied';
		setTimeout(() => (emailCopied = false), 1000);
	};

	const copyDiscord = async () => {
		await navigator.clipboard.writeText('refact0r');
		discordCopied = true;
		announcement = 'discord username copied';
		setTimeout(() => (discordCopied = false), 1000);
	};
</script>

<main>
	<h1>contact</h1>
	<p>ways to get in touch.</p>
	<div class="info">
		<EmailIcon />email <span class="sub" aria-hidden="true">-></span>
		<a href={email ? `mailto:${email}` : undefined} class="external">
			{email}<Arrow glyph="/>" />
		</a>
		<button class="copy-btn" onclick={copyEmail} aria-label="Copy email">
			{#if emailCopied}
				<CheckIcon />
			{:else}
				<CopyIcon />
			{/if}
		</button>
	</div>
	<div class="info">
		<DiscordIcon />discord <span class="sub" aria-hidden="true">-></span>
		<a href="https://discord.com/users/508863359777505290" class="external">
			refact0r<Arrow glyph="/>" />
		</a>
		<button class="copy-btn" onclick={copyDiscord} aria-label="Copy Discord username">
			{#if discordCopied}
				<CheckIcon />
			{:else}
				<CopyIcon />
			{/if}
		</button>
	</div>
	<br />
	<br />
	<h3>contact form</h3>
	<form onsubmit={handleSubmit}>
		<input type="text" name="name" placeholder="name" aria-label="name" required />
		<input
			type="email"
			name="email"
			placeholder="email (if you want a reply)"
			aria-label="email (if you want a reply)"
		/>
		<textarea
			name="message"
			placeholder="your message..."
			aria-label="your message"
			required
			rows="4"></textarea>
		<button type="submit">{status}</button>
	</form>
	<p class="sr-only" role="status">{announcement}</p>
</main>

<style>
	main {
		width: 100%;
		max-width: 53rem;
		margin: 0 auto 10rem auto;
		padding: 0 1.5rem;
	}
	a {
		font-family: 'Space Mono', monospace;
		font-size: 1.25rem;
	}

	.info {
		font-size: 1.25rem;
		margin: 0.5rem 0;
		font-family: 'Space Mono', monospace;

		:global(svg) {
			vertical-align: sub;
			margin-right: 0.75ch;
			transform: translateY(6%);
			font-size: 1.125em;
		}
	}

	.copy-btn {
		background: none;
		border: none !important;
		cursor: pointer;
		padding: 0rem;
		display: inline-flex;
		align-items: center;
		transition: color 0.2s;
		vertical-align: sub;
		transform: translateY(-4%);

		:global(svg) {
			font-size: 1.125rem;
			margin: 0;
		}

		&:hover {
			color: var(--txt-1);
		}

		&:focus-visible {
			outline: 2px solid var(--txt-2);
			outline-offset: 2px;
		}
	}

	form {
		display: grid;
		grid-template-columns: auto auto;
		gap: 1rem;
	}

	input[type='text'],
	input[type='email'],
	textarea,
	button[type='submit'] {
		background-color: transparent;
		border: none;
		padding: 1rem;
		color: inherit;
		font: inherit;
		font-size: 1.125rem;
		border: 2px solid var(--bg-3);
		transition: 0.2s;
		background-color: var(--bg-2);
		/* border-radius: 0.5rem; */

		&:focus {
			outline: none;
			border: 2px solid var(--txt-2);
		}
	}

	::placeholder {
		color: var(--txt-2);
	}

	textarea,
	button {
		grid-column: 1 / -1;
	}

	textarea {
		resize: vertical;
	}

	button {
		font-family: 'Space Mono', monospace;
		padding: 1rem;
		&:hover {
			border: 2px solid var(--txt-2);
		}
	}

	@media (max-width: 600px) {
		form {
			grid-template-columns: auto;
		}
	}
</style>
