import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import './prose.css';
import { RbProse } from './prose';

const meta = {
	title: 'Blocks/Prose',
	component: RbProse,
	args: {
		children: (
			<>
				<h2>Before you start</h2>
				<p>
					You need <strong>two evenings</strong>, a clean table and <a href="#clay">the right clay</a>. Set{' '}
					<code>cone 6</code> on the dial and leave it there.
				</p>
				<ul>
					<li>A wire to cut with</li>
					<li>
						Two sponges
						<ul>
							<li>one for water</li>
							<li>one for slip</li>
						</ul>
					</li>
				</ul>
				<blockquote>
					<p>If it looks finished, it is too thin.</p>
				</blockquote>
				<h3>The schedule</h3>
				<ol>
					<li>Warm the kiln for an hour.</li>
					<li>Hold for twenty minutes.</li>
				</ol>
				<table>
					<thead>
						<tr>
							<th scope="col">Cone</th>
							<th scope="col">Degrees</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td>6</td>
							<td>1222</td>
						</tr>
						<tr>
							<td>10</td>
							<td>1288</td>
						</tr>
					</tbody>
				</table>
				<pre>
					<code>hold(20)</code>
				</pre>
				<hr />
				<h4>One more thing</h4>
				<dl>
					<dt>Slip</dt>
					<dd>Clay and water, thin as cream.</dd>
				</dl>
			</>
		),
	},
} satisfies Meta<typeof RbProse>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
